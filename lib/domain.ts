import { z } from "zod";
export const skills = ["Listening", "Reading", "Writing", "Speaking"] as const;
export const types = [
  "Full section",
  "Partial",
  "Learning",
  "Full mock",
] as const;
export const evaluators = [
  "Official answer key",
  "Website",
  "Peer",
  "Self",
  "AI",
] as const;
const short = z.string().trim().max(240);
const long = z.string().trim().max(12000);
const required = short.min(1);
export const date = z.iso.date();
export const band = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.coerce.number().min(0).max(9).multipleOf(0.5),
);
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    schema.nullable(),
  );
const integer = z.coerce.number().int().nonnegative().max(100000);
const url = short.refine(
  (v) =>
    !v ||
    (URL.canParse(v) && ["http:", "https:"].includes(new URL(v).protocol)),
  "Use an http or https URL",
);
export const goalSchema = z.object({
  start: date,
  days: integer.min(1).max(730),
  daily: integer.min(1).max(500),
  timezone: required.refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }, "Unknown timezone"),
  Listening: band,
  Reading: band,
  Writing: band,
  Speaking: band,
});
export type Goal = z.infer<typeof goalSchema>;
export function today(timezone = "Asia/Dhaka") {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function distance(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
export const defaultGoal = (): Goal => ({
  start: today(),
  days: 90,
  daily: 20,
  timezone: "Asia/Dhaka",
  Listening: 7,
  Reading: 7,
  Writing: 7,
  Speaking: 7,
});
export const practiceSchema = z
  .object({
    day: date,
    module: z.enum(skills),
    type: z.enum(types),
    band: optional(band),
    correct: optional(integer),
    total: optional(integer.min(1)),
    minutes: integer,
    source: short,
    url,
    timed: z.boolean(),
    repeat: z.boolean(),
    evaluator: z.enum(evaluators),
    notes: long,
    errors: long,
  })
  .refine(
    (d) =>
      (d.correct === null && d.total === null) ||
      (d.correct !== null && d.total !== null && d.correct <= d.total),
    "Enter both raw marks, with correct answers within the total",
  );
export const wordSchema = z
  .object({
    day: date,
    word: required,
    meaning: long,
    bangla: long,
    pos: short,
    topic: short,
    examples: long,
    synonyms: long,
    antonyms: long,
    collocations: long,
    source: short,
    status: z.enum(["Captured", "Learning", "Mastered"]),
  })
  .refine(
    (d) => d.status === "Captured" || Boolean(d.meaning && d.examples),
    "Add a meaning and a personal example to complete this word",
  );
export type Value = string | number | boolean | null;
export type Data = Record<string, Value>;
export type Entry = {
  id: string;
  kind: string;
  day: string;
  title: string;
  data: Data;
  parentId: string | null;
};
export function comparable(e: Entry) {
  return (
    e.kind === "practice" &&
    e.data.band != null &&
    e.data.timed === true &&
    !e.data.repeat &&
    ["Full section", "Full mock"].includes(String(e.data.type))
  );
}
export function composite(scores: (number | null)[]) {
  return scores.length === 4 && scores.every((s) => s !== null)
    ? Math.round(scores.reduce<number>((a, b) => a + Number(b), 0) / 2) / 2
    : null;
}
export function latest(es: Entry[], skill: string) {
  return (
    es.find(
      (e) =>
        e.kind === "practice" && e.data.module === skill && e.data.band != null,
    )?.data.band ?? null
  );
}
export const pretty = (
  day: string,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) =>
  new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(
    new Date(day + "T12:00:00Z"),
  );
