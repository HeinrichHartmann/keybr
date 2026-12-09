import { test } from "node:test";
import { equal, isNotNull } from "rich-assert";
import { classifyRequest } from "./check-runtime.js";

const origin = "http://127.0.0.1:1234";

test("requests inside the sub-path are fine", () => {
  equal(classifyRequest(`${origin}/a/b/typing/assets/x.js`, origin), null);
  equal(classifyRequest("data:text/plain,hi", origin), null);
});

test("requests outside the sub-path are reported", () => {
  isNotNull(classifyRequest(`${origin}/assets/x.js`, origin));
  isNotNull(classifyRequest("http://example.com/a/b/typing/x.js", origin));
});

test("server endpoints are reported", () => {
  isNotNull(classifyRequest(`${origin}/_/sync/settings`, origin));
});
