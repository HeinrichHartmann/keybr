// Static reference check, design decision D13.1.
//
// Inspects a built output directory without running it:
// - HTML and CSS files must not reference files by absolute site paths;
// - script files must not contain absolute asset paths ("/assets/...");
// - statically referenced files (HTML href/src, CSS url()) must exist.
//
// Usage: node scripts/check-static.js [output-dir]

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const htmlAbsolute = [
  /\b(?:href|src|poster|action)\s*=\s*["']\/(?!\/)/gi,
  /["'`]\/assets\//g,
];
const cssAbsolute = [/url\(\s*["']?\/(?!\/)/gi, /["'`]\/assets\//g];
const scriptAbsolute = [/["'`]\/assets\//g];

function* walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      yield* walk(path);
    } else {
      yield path;
    }
  }
}

function isLocalReference(ref) {
  return (
    ref !== "" &&
    !/^[a-z][a-z0-9+.-]*:/i.test(ref) && // Scheme: http:, data:, mailto:
    !ref.startsWith("//") &&
    !ref.startsWith("#")
  );
}

function stripQuery(ref) {
  return ref.replace(/[?#].*$/, "");
}

function htmlReferences(text) {
  const refs = [];
  for (const m of text.matchAll(/\b(?:href|src)\s*=\s*["']([^"']*)["']/gi)) {
    refs.push(m[1]);
  }
  return refs;
}

function cssReferences(text) {
  const refs = [];
  for (const m of text.matchAll(
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi,
  )) {
    refs.push(m[1] ?? m[2] ?? m[3]);
  }
  return refs;
}

export function checkDirectory(dir) {
  const errors = [];
  const files = [...walk(dir)];
  if (!existsSync(join(dir, "index.html"))) {
    errors.push(`${dir}: index.html is missing`);
  }
  for (const file of files) {
    const rel = file.substring(dir.length + 1);
    const ext = extname(file);
    let patterns = null;
    let references = null;
    if (ext === ".html") {
      patterns = htmlAbsolute;
      references = htmlReferences;
    } else if (ext === ".css") {
      patterns = cssAbsolute;
      references = cssReferences;
    } else if (ext === ".js") {
      patterns = scriptAbsolute;
    } else {
      continue;
    }
    const text = readFileSync(file, "utf-8");
    for (const pattern of patterns) {
      for (const m of text.matchAll(pattern)) {
        const snippet = text.substring(m.index, m.index + 60).split("\n")[0];
        errors.push(`${rel}: absolute path reference: ${snippet}`);
        break;
      }
    }
    if (references != null) {
      for (const ref of references(text)) {
        if (isLocalReference(ref) && !ref.startsWith("/")) {
          const target = resolve(dirname(file), stripQuery(ref));
          if (!existsSync(target)) {
            errors.push(`${rel}: referenced file is missing: ${ref}`);
          }
        }
      }
    }
  }
  return { errors, count: files.length };
}

function main() {
  const dir = resolve(
    process.argv[2] ??
      join(dirname(fileURLToPath(import.meta.url)), "..", "build"),
  );
  if (!existsSync(dir)) {
    console.error(`check-static: output directory not found: ${dir}`);
    process.exit(1);
  }
  const { errors, count } = checkDirectory(dir);
  if (errors.length > 0) {
    console.error(`check-static: FAILED (${errors.length} problem(s))`);
    for (const error of errors) {
      console.error(`  ${error}`);
    }
    process.exit(1);
  }
  console.log(`check-static: OK (${count} files in ${dir})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
