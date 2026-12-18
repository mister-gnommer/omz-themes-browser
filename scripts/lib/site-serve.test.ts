import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { contentType, resolveRequest } from "./site-serve.ts";

const ROOT = "/srv/dist";

test("request paths map to files inside the root", () => {
  assert.equal(resolveRequest(ROOT, "/"), join(ROOT, "index.html"));
  assert.equal(resolveRequest(ROOT, "/?show=time"), join(ROOT, "index.html"));
  assert.equal(resolveRequest(ROOT, "/main.js"), join(ROOT, "main.js"));
  assert.equal(resolveRequest(ROOT, "/sub/file.css"), join(ROOT, "sub", "file.css"));
});

test("traversal and malformed paths are refused", () => {
  assert.equal(resolveRequest(ROOT, "/../secret"), null);
  assert.equal(resolveRequest(ROOT, "/%2e%2e/secret"), null);
  assert.equal(resolveRequest(ROOT, "/..%2f..%2fetc/passwd"), null);
  assert.equal(resolveRequest(ROOT, "/%E0%A4%A"), null);
  assert.equal(resolveRequest(ROOT, "/a%00b"), null);
});

test("content types cover the site's files", () => {
  assert.match(contentType("index.html"), /text\/html/);
  assert.match(contentType("main.js"), /javascript/);
  assert.equal(contentType("dark.png"), "image/png");
  assert.match(contentType("NOTICE"), /text\/plain/);
});
