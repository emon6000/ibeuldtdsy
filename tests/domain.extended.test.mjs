
import test from "node:test";
import assert from "node:assert/strict";

import {
  band,
  goalSchema,
  defaultGoal,
  today,
  distance,
  shift,
  latest,
  pretty,
  composite,
  comparable,
} from "../lib/domain.ts";

test("Band score boundary values", () => {
  for (const value of [0, 0.5, 8.5, 9]) {
    assert.ok(band.safeParse(value).success);
  }

  for (const value of [-0.5, 9.5, 6.2]) {
    assert.ok(!band.safeParse(value).success);
  }
});

test("Default goal configuration", () => {
  const goal = defaultGoal();

  assert.equal(goal.days, 90);
  assert.equal(goal.daily, 20);
  assert.equal(goal.timezone, "Asia/Dhaka");
  assert.equal(goal.Listening, 7);
  assert.equal(goal.Reading, 7);
  assert.equal(goal.Writing, 7);
  assert.equal(goal.Speaking, 7);

  assert.ok(goalSchema.safeParse(goal).success);
});

test("Goal duration boundary values", () => {
  const goal = defaultGoal();

  for (const days of [1, 2, 729, 730]) {
    assert.ok(goalSchema.safeParse({
      ...goal, days
    }).success);
  }

  for (const days of [0, 731]) {
    assert.ok(!goalSchema.safeParse({
      ...goal, days
    }).success);
  }
});

test("Daily target boundary values", () => {
  const goal = defaultGoal();

  for (const daily of [1, 2, 499, 500]) {
    assert.ok(goalSchema.safeParse({
      ...goal, daily
    }).success);
  }

  for (const daily of [0, 501]) {
    assert.ok(!goalSchema.safeParse({
      ...goal, daily
    }).success);
  }
});

test("Timezone validation", () => {
  const goal = defaultGoal();

  assert.ok(goalSchema.safeParse({
    ...goal,
    timezone: "Asia/Dhaka"
  }).success);

  assert.ok(!goalSchema.safeParse({
    ...goal,
    timezone: "Invalid/Timezone"
  }).success);

  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
});

test("Date distance and calendar boundaries", () => {
  assert.equal(distance("2026-12-06", "2026-12-07"), 1);
  assert.equal(distance("2026-12-06", "2026-12-06"), 0);
  assert.equal(distance("2026-12-07", "2026-12-06"), -1);

  assert.equal(shift("2026-12-31", 1), "2027-01-01");
  assert.equal(shift("2025-02-28", 1), "2025-03-01");
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
});

test("Overall band extreme and missing values", () => {
  assert.equal(composite([9, 9, 9, 9]), 9);
  assert.equal(composite([0, 0, 0, 0]), 0);
  assert.equal(composite([7, 7, 7]), null);
  assert.equal(composite([]), null);
});

test("Comparable full mock and unrelated entry", () => {
  const entry = {
    kind: "practice",
    data: {
      band: 7,
      timed: true,
      repeat: false,
      type: "Full mock"
    }
  };

  assert.ok(comparable(entry));
  assert.ok(!comparable({
    ...entry,
    kind: "journal"
  }));
});

test("Latest skill score retrieval", () => {
  const entries = [
    {
      kind: "journal",
      data: {}
    },
    {
      kind: "practice",
      data: { module: "Reading", band: 6 }
    },
    {
      kind: "practice",
      data: { module: "Listening", band: null }
    },
    {
      kind: "practice",
      data: { module: "Listening", band: 7 }
    },
    {
      kind: "practice",
      data: { module: "Listening", band: 6 }
    }
  ];

  assert.equal(latest(entries, "Listening"), 7);
  assert.equal(latest(entries, "Reading"), 6);
  assert.equal(latest(entries, "Speaking"), null);
  assert.equal(latest([], "Listening"), null);
});

test("Date display formatting", () => {
  assert.equal(pretty("2026-12-06"), "Dec 6");

  assert.equal(
    pretty("2026-12-06", { year: "numeric" }),
    "2026"
  );
});
