import { correctHistory } from "@/lib/history";
import { saveExtended, InputError, extensionKinds } from "@/lib/extensions";
import type { Entry } from "@/lib/domain";
import { cookies } from "next/headers";
import { isTrustedOrigin } from "@/lib/trusted-origin";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@journey/db";
import { db } from "@/lib/db";
import { user, session, hashPassword, verify, digest } from "@/lib/auth";
import {
  goalSchema,
  defaultGoal,
  practiceSchema,
  wordSchema,
  type Data,
} from "@/lib/domain";
const fail = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const allowed = process.env.APP_TRUSTED_ORIGINS ?? process.env.APP_ORIGIN;
  if (!isTrustedOrigin(origin, allowed))
    return fail("Untrusted request origin", 403);
  try {
    const form = await req.formData();
    const f = Object.fromEntries(form) as Record<string, string>;
    const ok = (view = "home") =>
      NextResponse.json({
        view,
        day: ["journal", "task"].includes(view) ? f.day : undefined,
      });
    if (f.action === "login" || f.action === "register") {
      const email = z.email().max(254).parse(f.email.trim().toLowerCase()),
        password = z.string().min(1).max(160).parse(f.password);
      const key = "auth:" + digest(email);
      const windowStart = new Date(Date.now() - 15 * 60000);
      const attempts = await db.$queryRaw<
        { count: number }[]
      >`INSERT INTO "JourneyAttempt" ("key","count","since") VALUES (${key},1,NOW()) ON CONFLICT ("key") DO UPDATE SET "count"=CASE WHEN "JourneyAttempt"."since"<${windowStart} THEN 1 ELSE "JourneyAttempt"."count"+1 END,"since"=CASE WHEN "JourneyAttempt"."since"<${windowStart} THEN NOW() ELSE "JourneyAttempt"."since" END RETURNING "count"`;
      if (attempts[0].count > 10)
        return fail("Too many attempts. Try again in 15 minutes.", 429);
      let account = await db.journeyUser.findUnique({ where: { email } });
      if (f.action === "register") {
        const name = z.string().trim().min(1).max(80).parse(f.name);
        z.string().min(12, "Use at least 12 characters").parse(password);
        const hash = await hashPassword(password);
        account = await db.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(736495212)`;
          if ((await tx.journeyUser.count()) >= 2)
            throw Error("Both account slots are in use.");
          return tx.journeyUser.create({
            data: { email, name, hash, goal: defaultGoal() },
          });
        });
      } else if (!account || !(await verify(password, account.hash)))
        return fail("Email or password is incorrect.", 401);
      if (!account) return fail("Account unavailable");
      await db.journeyAttempt.deleteMany({ where: { key } });
      await session(account.id, origin.startsWith("https:"));
      return ok();
    }
    const owner = await user();
    if (!owner) return fail("Sign in to continue.", 401);
    if (f.action === "logout") {
      const c = await cookies();
      await db.journeySession.deleteMany({
        where: {
          token: digest(c.get("journey")?.value ?? ""),
          userId: owner.id,
        },
      });
      c.delete("journey");
      return ok();
    }
    if (f.action === "goal") {
      await db.journeyUser.update({
        where: { id: owner.id },
        data: { goal: goalSchema.parse(f) },
      });
      return ok("settings");
    }
    const { kind, id } = f;
    if (
      !["practice", "word", "review", ...extensionKinds].includes(kind) ||
      !["save", "delete", "review", "defaults", "toggle"].includes(f.action)
    )
      return fail("Unknown action");
    const existing = id
      ? await db.journeyEntry.findFirst({
          where: { id, userId: owner.id, kind },
        })
      : null;
    if (id && !existing) return fail("Entry unavailable", 404);
    if (existing?.kind === "practice" && existing.parentId)
      return fail("Edit the linked mock to change this score.");
    if (
      kind === "review" &&
      existing?.parentId &&
      ["save", "delete"].includes(f.action)
    ) {
      await correctHistory(owner.id, id, existing.parentId, f.action, f);
      return ok("revision");
    }
    if (f.action === "delete" && existing) {
      await db.journeyEntry.delete({
        where: { id_userId: { id, userId: owner.id } },
      });
      return ok(kind);
    }
    if (
      extensionKinds.includes(kind) ||
      ["review", "defaults", "toggle"].includes(f.action)
    ) {
      const view = await saveExtended(
        f,
        owner.id,
        goalSchema.parse(owner.goal),
        existing as unknown as Entry | null,
      );
      if (view) return ok(view);
    }
    let data: Data;
    let title: string;
    if (kind === "practice") {
      const p = practiceSchema.parse({
        ...f,
        timed: f.timed === "on",
        repeat: f.repeat === "on",
      });
      if (p.type === "Full mock")
        return fail("Log all four scores from the mock history page.");
      data = p;
      title = p.module + " · " + p.type;
    } else if (kind === "word") {
      const w = wordSchema.parse(f);
      if (
        !f.confirmDuplicate &&
        (await db.journeyEntry.findFirst({
          where: {
            userId: owner.id,
            kind,
            title: { equals: w.word, mode: "insensitive" },
            ...(id ? { id: { not: id } } : {}),
          },
        }))
      )
        return fail(
          "This word already exists. Select ‘Save a separate sense’ to keep both.",
        );
      data = {
        ...w,
        stage: Number((existing?.data as Data)?.stage ?? 0),
        due: (existing?.data as Data)?.due ?? w.day,
      };
      title = w.word;
    } else return fail("Unknown record type");
    const row = { kind, title, day: f.day, data };
    if (existing)
      await db.journeyEntry.update({
        where: { id_userId: { id, userId: owner.id } },
        data: row,
      });
    else await db.journeyEntry.create({ data: { ...row, userId: owner.id } });
    return ok(kind);
  } catch (e) {
    if (e instanceof InputError) return fail(e.message);
    if (e instanceof z.ZodError)
      return fail(
        e.issues
          .map((i) => [i.path.join("."), i.message].filter(Boolean).join(" "))
          .join(". "),
      );
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fail("That entry already exists.");
    return fail(
      e instanceof Error && e.message === "Both account slots are in use."
        ? e.message
        : "Could not save. Check the fields and try again.",
    );
  }
}
