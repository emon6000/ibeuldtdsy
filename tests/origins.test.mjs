import assert from "node:assert/strict";
import test from "node:test";
import { isTrustedOrigin } from "../lib/trusted-origin.ts";

const origins = ["http://127.0.0.1:3001", "http://localhost:3001", "https://journey.example.test"];
const list = origins.join(", ");

test("all three configured origins are trusted simultaneously", () => {
  for (const origin of origins) assert.ok(isTrustedOrigin(origin, list));
});

test("missing, different and malformed origins are rejected", () => {
  for (const origin of [null, "null", "http://localhost:3000", origins[2] + ".example",
    origins[2] + "/", origins.join(","), origins[2].replace("https:", "http:")]) {
    assert.equal(isTrustedOrigin(origin, list), false);
  }
  for (const invalid of ["*", "https://*.example", "file://", "https://u@example.com", "https://example.com/path", "http://example.com"]) {
    assert.equal(isTrustedOrigin(invalid, invalid), false);
  }
  assert.equal(isTrustedOrigin(origins[0], undefined), false);
  assert.equal(isTrustedOrigin(origins[2], "*.ts.net"), false);
});
