import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import { sourceWarnings } from "./source-state.js";

test("silent on a clean commit contained in a fork branch", () => {
  deepEqual(
    sourceWarnings({
      status: "",
      remote: "github",
      remoteBranches: "  github/master\n  origin/master\n",
    }),
    [],
  );
});

test("warns on uncommitted changes", () => {
  const warnings = sourceWarnings({
    status: " M file.ts\n",
    remote: "github",
    remoteBranches: "  github/master\n",
  });
  equal(warnings.length, 1);
  equal(warnings[0].includes("uncommitted"), true);
});

test("warns when the commit is not on the fork remote", () => {
  const warnings = sourceWarnings({
    status: "",
    remote: "github",
    remoteBranches: "  origin/master\n",
  });
  equal(warnings.length, 1);
  equal(warnings[0].includes("not contained"), true);
});

test("warns when there is no fork remote", () => {
  equal(
    sourceWarnings({ status: "", remote: null, remoteBranches: null }).length,
    1,
  );
});
