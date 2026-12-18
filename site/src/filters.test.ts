import assert from "node:assert/strict";
import { test } from "node:test";
import { FACT_KEYS } from "./facts.ts";
import { filterPanel, emptyFilters, matches, parseFilters, serializeFilters, type Filters, type Mode } from "./filters.ts";

function tags(trueKeys: string[]): Record<string, boolean> {
  return Object.fromEntries(FACT_KEYS.map((k) => [k, trueKeys.includes(k)]));
}

function filters(modes: Record<string, Mode>): Filters {
  return { ...emptyFilters(), ...modes };
}

test("don't care everywhere matches every theme", () => {
  assert.equal(matches(tags([]), emptyFilters()), true);
  assert.equal(matches(tags(FACT_KEYS.slice()), emptyFilters()), true);
});

test("show and hide combine with AND", () => {
  const f = filters({ "two-line": "show", time: "hide" });
  assert.equal(matches(tags(["two-line"]), f), true);
  assert.equal(matches(tags(["two-line", "time"]), f), false);
  assert.equal(matches(tags([]), f), false);
});

test("requiring both backgrounds keeps only themes readable on both", () => {
  const f = filters({ "light-friendly": "show", "dark-friendly": "show" });
  assert.equal(matches(tags(["light-friendly", "dark-friendly"]), f), true);
  assert.equal(matches(tags(["dark-friendly"]), f), false);
});

test("URL parsing ignores unknown facts, merges repeats and drops conflicts", () => {
  const parsed = parseFilters("?show=git-status,sparkles&hide=two-line,two-line&hide=time&show=user&hide=user");
  assert.equal(parsed["git-status"], "show");
  assert.equal(parsed["two-line"], "hide");
  assert.equal(parsed.time, "hide");
  assert.equal(parsed.user, "any");
  assert.equal(Object.hasOwn(parsed, "sparkles"), false);
});

test("serializing is ordered, keeps other params, and is empty for don't care", () => {
  assert.equal(serializeFilters(emptyFilters(), "?show=time"), "");
  assert.equal(serializeFilters(emptyFilters(), "?lang=en&show=time"), "?lang=en");
  const f = filters({ time: "hide", "git-status": "show", "two-line": "show" });
  assert.equal(serializeFilters(f, ""), "?show=two-line,git-status&hide=time");
});

test("parse then serialize round-trips", () => {
  const search = "?show=two-line,git-status&hide=time";
  assert.equal(serializeFilters(parseFilters(search), ""), search);
});

test("light variant is independent of readability", () => {
  const f = parseFilters("?show=light-variant");
  assert.ok(matches(tags(["light-variant"]), f));
  assert.ok(!matches(tags(["light-friendly"]), f));
});

test("selected filters start neutral and only answers survive sharing", () => {
  const panel = filterPanel("?show=user,time,bogus&hide=time");
  assert.deepEqual([...panel.selected], ["user"]);
  panel.selected.add("time");
  assert.equal(serializeFilters(panel.modes, "?x=1"), "?x=1&show=user");
  panel.modes.time = "show";
  assert.equal(serializeFilters(panel.modes, ""), "?show=user,time");
  panel.modes.time = "hide";
  assert.equal(serializeFilters(panel.modes, ""), "?show=user&hide=time");
  panel.remove("time");
  panel.selected.add("time");
  assert.equal(panel.modes.time, "any");
  panel.reset();
  assert.equal(panel.selected.size, 0);
  assert.deepEqual(panel.modes, emptyFilters());
});
