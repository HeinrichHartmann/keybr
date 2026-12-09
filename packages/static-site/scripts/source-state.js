// Warns, without failing the build, when the source of the build would not be
// publicly available: uncommitted changes, or a commit that is not contained
// in any branch of the fork remote. See design decision D9.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/**
 * Decides which warnings to print. Pure function of the git outputs.
 *
 * @param {object} state
 * @param {string} state.status Output of `git status --porcelain`.
 * @param {string | null} state.remote Name of the fork remote, if found.
 * @param {string | null} state.remoteBranches Output of
 *   `git branch -r --contains <commit>`, if it could be determined.
 * @returns {string[]} The warnings, empty when the source state is fine.
 */
export function sourceWarnings({ status, remote, remoteBranches }) {
  const warnings = [];
  if (status.trim() !== "") {
    warnings.push(
      "The working tree has uncommitted changes. The deployed source would not be publicly available.",
    );
  }
  if (remote == null) {
    warnings.push(
      "No git remote for the fork was found. The deployed source may not be publicly available.",
    );
  } else if (
    !remoteBranches
      .split("\n")
      .map((line) => line.trim())
      .some((line) => line.startsWith(`${remote}/`))
  ) {
    warnings.push(
      `The current commit is not contained in any branch of the remote "${remote}". The deployed source would not be publicly available. Push it first.`,
    );
  }
  return warnings;
}

const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });

export const defaultRepositoryUrl =
  process.env.STATIC_SITE_REPOSITORY_URL ??
  "https://github.com/HeinrichHartmann/keybr.com";

function normalize(url) {
  return url
    .trim()
    .replace(/^git@github\.com:/, "https://github.com/")
    .replace(/^ssh:\/\/git@github\.com\//, "https://github.com/")
    .replace(/\.git$/, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

export function findForkRemote(repositoryUrl = defaultRepositoryUrl) {
  for (const name of git("remote").split("\n").filter(Boolean)) {
    try {
      if (
        normalize(git("remote", "get-url", name)) === normalize(repositoryUrl)
      ) {
        return name;
      }
    } catch {
      // Ignore.
    }
  }
  return null;
}

export function currentCommit() {
  return git("rev-parse", "HEAD").trim();
}

function main() {
  const commit = currentCommit();
  const remote = findForkRemote();
  let remoteBranches = null;
  if (remote != null) {
    try {
      remoteBranches = git("branch", "-r", "--contains", commit);
    } catch {
      remoteBranches = "";
    }
  }
  const warnings = sourceWarnings({
    status: git("status", "--porcelain"),
    remote,
    remoteBranches,
  });
  for (const warning of warnings) {
    console.warn(`\nWARNING (static-site source): ${warning}`);
  }
  if (warnings.length > 0) {
    console.warn(
      "The source link in the app points to the commit " +
        `${commit.substring(0, 12)}. Continuing the build.\n`,
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
