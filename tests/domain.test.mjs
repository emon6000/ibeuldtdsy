import test from "node:test";
import assert from "node:assert/strict";
import {
  comparable,
  composite,
  shift,
  practiceSchema,
  wordSchema,
} from "../lib/domain.ts";
test("Band rounding, missing sections and comparable attempts", () => {
  assert.equal(composite([6, 6, 6, 7]), 6.5);
  assert.equal(composite([6, 7, 7, 7]), 7);
  assert.equal(composite([null, 7, 7, 7]), null);
  const entry = {
    kind: "practice",
    data: { band: 0, timed: true, repeat: false, type: "Full section" },
  };
  assert.ok(comparable(entry));
  for (const patch of [
    { repeat: true },
    { type: "Partial" },
    { timed: false },
    { band: null },
  ])
    assert.ok(!comparable({ ...entry, data: { ...entry.data, ...patch } }));
});
test("Validate raw scores, half bands, safe links and complete words", () => {
  const p = {
    day: "2020-01-01",
    module: "Listening",
    type: "Partial",
    band: "",
    correct: "3",
    total: "4",
    minutes: 0,
    source: "",
    url: "",
    timed: false,
    repeat: false,
    evaluator: "Self",
    notes: "",
    errors: "",
  };
  assert.ok(practiceSchema.safeParse(p).success);
  for (const patch of [
    { total: 2 },
    { band: "6.2" },
    { url: "javascript:alert(1)" },
    { day: "2026-02-30" },
  ])
    assert.ok(!practiceSchema.safeParse({ ...p, ...patch }).success);
  const w = {
    day: p.day,
    word: "example",
    meaning: "",
    bangla: "",
    pos: "",
    topic: "",
    examples: "",
    synonyms: "",
    antonyms: "",
    collocations: "",
    source: "",
    status: "Captured",
  };
  assert.ok(wordSchema.safeParse(w).success);
  assert.ok(!wordSchema.safeParse({ ...w, status: "Learning" }).success);
  assert.equal(shift("2024-02-28", 2), "2024-03-01");
});
import { nextReview } from "../lib/revision.ts";
test("Master only after the 30-day interval and reset on Again", () => {
  let stage = 0;
  for (const days of [1, 3, 7, 14, 30]) {
    const n = nextReview(stage, "Good");
    assert.equal(n.days, days);
    assert.equal(n.status, "Learning");
    stage = n.stage;
  }
  assert.equal(nextReview(stage, "Good").status, "Mastered");
  assert.equal(nextReview(3, "Again").stage, 0);
  assert.equal(nextReview(3, "Hard").stage, 3);
});
