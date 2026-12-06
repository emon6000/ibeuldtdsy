import { z } from "zod";
import { db } from "./db";
import {
  band,
  date,
  skills,
  evaluators,
  shift,
  today,
  goalSchema,
  composite,
  type Data,
  type Entry,
  type Goal,
} from "./domain";
import { nextReview } from "./revision";
import { digest } from "./auth";
const line = z.string().trim().max(240),
  body = z.string().trim().max(12000),
  required = line.min(1),
  minutes = z.coerce.number().int().min(0).max(100000);
const estimate = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  band.nullable(),
);
const archive = {
  day: date,
  title: required,
  question: body.min(1),
  original: body.min(1),
  revised: body,
  evaluator: required,
  notes: body,
  criterion1: estimate,
  criterion2: estimate,
  criterion3: estimate,
  criterion4: estimate,
  practiceId: line,
};
const schemas = {
  writing: z.object({ ...archive, part: z.enum(["Task 1", "Task 2"]) }),
  speaking: z.object({
    ...archive,
    part: z.enum(["Part 1", "Part 2", "Part 3"]),
  }),
  mistake: z.object({
    day: date,
    module: z.enum(skills),
    category: required,
    original: body.min(1),
    correction: body.min(1),
    explanation: body,
    status: z.enum(["Open", "Revisiting", "Resolved"]),
    source: line,
    practiceId: line,
  }),
  journal: z.object({
    day: date,
    learning: body.min(1),
    difficulties: body,
    nextSteps: body,
    productivity: z.enum(["", "1", "2", "3", "4", "5"]),
  }),
  task: z.object({
    day: date,
    title: required,
    module: z.enum(["", ...skills]),
    completed: z.boolean(),
  }),
  resource: z.object({
    day: date,
    title: required,
    url: z
      .url()
      .max(2048)
      .refine((v) => /^https?:\/\//i.test(v), "Use an HTTPS or HTTP link"),
    category: line,
    notes: body,
  }),
  mock: z.object({
    day: date,
    source: required,
    notes: body,
    repeat: z.boolean(),
    untimed: z.boolean(),
    receptiveEvaluator: z.enum(evaluators).default("Self"),
    productiveEvaluator: z.enum(evaluators).default("Self"),
    Listening: band,
    Reading: band,
    Writing: band,
    Speaking: band,
    ListeningMinutes: minutes,
    ReadingMinutes: minutes,
    WritingMinutes: minutes,
    SpeakingMinutes: minutes,
  }),
};
export class InputError extends Error {}
export const extensionKinds = Object.keys(schemas);
export async function saveExtended(
  f: Record<string, string>,
  userId: string,
  goal: Goal,
  existing: Entry | null,
) {
  const { kind, action } = f,
    day = today(goal.timezone);
  if (action === "review") {
    const rating = z.enum(["Again", "Hard", "Good"]).parse(f.rating);
    if (!existing || kind !== "word")
      throw new InputError("Select a vocabulary entry.");
    await db.$transaction(
      async (tx) => {
        const previous = await tx.journeyEntry.findFirstOrThrow({
          where: { id: existing.id, userId, kind: "word" },
        });
        const data = previous.data as Data;
        if (data.status !== "Learning" || String(data.due) > day)
          throw new InputError("This word is no longer due.");
        const next = nextReview(Number(data.stage), rating);
        await tx.journeyEntry.update({
          where: { id_userId: { id: previous.id, userId } },
          data: {
            data: {
              ...data,
              status: next.status,
              stage: next.stage,
              due: shift(day, next.days),
            },
          },
        });
        await tx.journeyEntry.create({
          data: {
            userId,
            parentId: previous.id,
            kind: "review",
            day,
            title: previous.title,
            data: { rating, stage: next.stage },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return "revision";
  }
  if (action === "defaults") {
    const start = date.parse(f.day),
      g = goalSchema.parse(goal);
    const tasks = [
      {
        day: start,
        title: "Collect " + g.daily + " vocabulary words",
        key: "vocabulary",
      },
      { day: start, title: "Review due flashcards", key: "revision" },
      {
        day: shift(start, (7 - new Date(start + "T12:00:00Z").getUTCDay()) % 7),
        title: "Complete a full IELTS mock",
        key: "mock",
      },
    ];
    await db.journeyEntry.createMany({
      data: tasks.map((t) => ({
        id: digest(userId + t.day + t.key),
        userId,
        kind: "task",
        day: t.day,
        title: t.title,
        data: { day: t.day, title: t.title, module: "", completed: false },
      })),
      skipDuplicates: true,
    });
    return "task";
  }
  if (action === "toggle" && existing?.kind === "task") {
    const data = existing.data;
    await db.journeyEntry.update({
      where: { id_userId: { id: existing.id, userId } },
      data: { data: { ...data, completed: f.completed === "yes" } },
    });
    return "task";
  }
  if (!Object.hasOwn(schemas, kind)) return null;
  const data = schemas[kind as keyof typeof schemas].parse({
    ...f,
    completed: f.completed === "on", repeat:f.repeat==="on", untimed:f.untimed==="on",
  }) as Data;
  const title = String(
    data.title ?? data.category ?? data.source ?? "Journal · " + data.day,
  );
  const parentId =
    ["mistake", "writing", "speaking"].includes(kind) && data.practiceId
      ? String(data.practiceId)
      : null;
  if (
    parentId &&
    !(await db.journeyEntry.findFirst({
      where: { id: parentId, userId, kind: "practice" },
    }))
  )
    throw new InputError("Choose a practice session from your workspace.");
  const row = { kind, day: String(data.day), title, data, parentId };
  await db.$transaction(async (tx) => {
    const saved = existing
      ? await tx.journeyEntry.update({
          where: { id_userId: { id: existing.id, userId } },
          data: row,
        })
      : await tx.journeyEntry.create({ data: { ...row, userId } });
    if (kind === "mock") {
      for (const skill of skills) {
        const child = {
          userId,
          parentId: saved.id,
          kind: "practice",
          day: row.day,
          title: skill + " · Full mock",
          data: {
            day: row.day,
            module: skill,
            type: "Full mock",
            band: data[skill],
            minutes: data[skill + "Minutes"],
            source: data.source,
            notes: data.notes,
            timed: !data.untimed,
            repeat: data.repeat,
            evaluator:
              skill === "Writing" || skill === "Speaking"
                ? data.productiveEvaluator
                : data.receptiveEvaluator,
            errors: "",
            correct: null,
            total: null,
            url: "",
          },
        };
        const old = await tx.journeyEntry.findFirst({
          where: {
            userId,
            parentId: saved.id,
            kind: "practice",
            data: { path: ["module"], equals: skill },
          },
        });
        if (old)
          await tx.journeyEntry.update({
            where: { id_userId: { id: old.id, userId } },
            data: child,
          });
        else await tx.journeyEntry.create({ data: child });
      }
    }
  });
  return kind;
}
export function mockOverall(r: Entry) {
  return composite(skills.map((s) => Number(r.data[s])));
}
