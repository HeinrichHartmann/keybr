// A local static file server that mimics typical static hosts such as S3:
// content types are derived from the file extension, and unknown extensions
// are served as `binary/octet-stream`. Design decisions D12 and D13.

import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const known = new Map([
  [".html", "text/html"],
  [".js", "application/javascript"],
  [".css", "text/css"],
  [".json", "application/json"],
  [".map", "application/json"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".svg", "image/svg+xml"],
  [".ico", "image/x-icon"],
  [".woff2", "font/woff2"],
  [".mp3", "audio/mpeg"],
  [".txt", "text/plain"],
]);

/**
 * Returns the content type for a file the way S3 does: by extension, with
 * `binary/octet-stream` for unknown extensions.
 *
 * With `mapData` set, `*.data` files are served as
 * `application/octet-stream` instead, which is what the app requires and what
 * the deployment docs prescribe (`aws s3 sync --content-type ...`).
 */
export function contentTypeOf(path, { mapData = false } = {}) {
  const ext = extname(path).toLowerCase();
  if (mapData && ext === ".data") {
    return "application/octet-stream";
  }
  return known.get(ext) ?? "binary/octet-stream";
}

/**
 * Starts the server on a free local port.
 *
 * @param {object} options
 * @param {string} options.dir Directory to serve.
 * @param {string} [options.basePath] URL path prefix, ends with a slash.
 * @param {boolean} [options.mapData] Serve `*.data` as application/octet-stream.
 * @returns {Promise<{port: number, close: () => Promise<void>}>}
 */
export async function startServer({
  dir,
  basePath = "/a/b/typing/",
  mapData = false,
}) {
  const server = createServer((req, res) => {
    handle(req, res).catch((err) => {
      res.statusCode = 500;
      res.end(String(err));
    });
  });

  async function handle(req, res) {
    const { pathname } = new URL(req.url, "http://localhost");
    if (!pathname.startsWith(basePath)) {
      return notFound(res);
    }
    let rel = decodeURIComponent(pathname.substring(basePath.length));
    if (rel === "") {
      rel = "index.html";
    }
    const file = normalize(join(dir, rel));
    if (!file.startsWith(dir + sep)) {
      return notFound(res);
    }
    try {
      if (!(await stat(file)).isFile()) {
        return notFound(res);
      }
      const body = await readFile(file);
      res.statusCode = 200;
      res.setHeader("Content-Type", contentTypeOf(file, { mapData }));
      res.setHeader("Content-Length", body.length);
      res.end(body);
    } catch {
      notFound(res);
    }
  }

  function notFound(res) {
    res.statusCode = 404;
    res.end("not found");
  }

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  return {
    port: server.address().port,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
