import {
  randomBytes,
  scrypt as derive,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { db } from "./db";
const scrypt = promisify(derive);
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function hashPassword(p: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + ((await scrypt(p, salt, 64)) as Buffer).toString("hex");
}
export async function verify(p: string, hash: string) {
  const [salt, key] = hash.split(".");
  return timingSafeEqual(
    (await scrypt(p, salt, 64)) as Buffer,
    Buffer.from(key, "hex"),
  );
}
export async function user() {
  const token = (await cookies()).get("journey")?.value;
  if (!token) return null;
  const s = await db.journeySession.findUnique({
    where: { token: digest(token) },
    include: { owner: true },
  });
  return s && s.expires > new Date() ? s.owner : null;
}
export async function session(userId: string, secure: boolean) {
  const token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + 14 * 86400000);
  await db.journeySession.create({
    data: { token: digest(token), userId, expires },
  });
  (await cookies()).set("journey", token, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    expires,
    path: "/",
  });
}
