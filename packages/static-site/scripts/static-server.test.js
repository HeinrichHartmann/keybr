import { test } from "node:test";
import { equal } from "rich-assert";
import { contentTypeOf } from "./static-server.js";

test("known extensions", () => {
  equal(contentTypeOf("a/index.html"), "text/html");
  equal(contentTypeOf("a/x.js"), "application/javascript");
  equal(contentTypeOf("a/x.woff2"), "font/woff2");
});

test("unknown extensions are binary/octet-stream like S3", () => {
  equal(contentTypeOf("a/model-de.data"), "binary/octet-stream");
  equal(contentTypeOf("a/x.stats"), "binary/octet-stream");
});

test("documented mapping for data files", () => {
  equal(
    contentTypeOf("a/model-de.data", { mapData: true }),
    "application/octet-stream",
  );
  equal(contentTypeOf("a/x.js", { mapData: true }), "application/javascript");
});
