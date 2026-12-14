import assert from "node:assert/strict";
import { test } from "node:test";
import { stampRecord } from "./stamp.ts";

test("stamping fills script-owned fields and keeps unknown keys for validate to flag", () => {
  const agentOutput = { theme: "t", tags: {}, colors: {}, lint_waivers: [{ rule: "x" }] };
  const stamped = stampRecord(agentOutput, "PROMPT=$'\\ue0b0'", "b".repeat(64));

  assert.equal(stamped["nerd-font"], true);
  assert.equal(stamped.briefSha256, "b".repeat(64));
  assert.deepEqual(stamped.lint_waivers, [{ rule: "x" }]);
  assert.deepEqual(Object.keys(stamped), ["theme", "themeSha256", "briefSha256", "nerd-font", "tags", "colors", "lint_waivers"]);
});
