// Downloads the original sources of the library texts into library/sources/
// (git-ignored) and checks them against library/sources.lock (sha256 and URL).
//
//   node library/scripts/fetch-sources.mjs           # fetch what is missing
//   node library/scripts/fetch-sources.mjs --update  # rewrite the lock file
//
// eBible.org archives are unpacked to library/sources/bible/<name>/.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const library = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = join(library, "sources");
const lockFile = join(library, "sources.lock");
const update = process.argv.includes("--update");

const archives = ["eng-web", "deu1912", "latVUC"].map((name) => ({
  name,
  url: `https://ebible.org/Scriptures/${name}_usfm.zip`,
}));

const lock = new Map(
  existsSync(lockFile)
    ? readFileSync(lockFile, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => {
          const [hash, url] = line.split(/\s+/);
          return [url, hash];
        })
    : [],
);

mkdirSync(join(sources, "downloads"), { recursive: true });
for (const { name, url } of archives) {
  const zip = join(sources, "downloads", `${name}.zip`);
  const dir = join(sources, "bible", name);
  if (existsSync(zip) && existsSync(dir)) continue;
  console.log(`fetch ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const hash = createHash("sha256").update(data).digest("hex");
  if (update) {
    lock.set(url, hash);
  } else if (lock.get(url) !== hash) {
    throw new Error(
      `${url}: checksum ${hash} does not match library/sources.lock ` +
        "(upstream changed? review it, then run with --update)",
    );
  }
  writeFileSync(zip, data);
  mkdirSync(dir, { recursive: true });
  execFileSync("unzip", ["-q", "-o", zip, "-d", dir]);
}
if (update) {
  writeFileSync(
    lockFile,
    [...lock].map(([url, hash]) => `${hash}  ${url}`).join("\n") + "\n",
  );
}
console.log("sources ok");
