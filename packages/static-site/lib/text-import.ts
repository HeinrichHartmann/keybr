import { readFrontMatter } from "./custom-library.ts";

/**
 * Imports texts from a link, straight from the browser. This works for hosts
 * that allow other sites to read their files (CORS): raw GitHub files, gists,
 * GitHub folders (through the GitHub API) and GitHub Pages. Other sites
 * usually refuse; then the file has to be downloaded and imported from disk.
 */
export type ImportedText = {
  readonly title: string;
  readonly source: string;
  readonly origin: string;
};

export class ImportError extends Error {
  constructor(
    readonly reason: "blocked" | "notFound" | "empty" | "tooMany",
    message: string,
  ) {
    super(message);
  }
}

type Fetch = (url: string) => Promise<Response>;

/** At most this many files are imported from one gist or folder. */
export const maxFiles = 100;

const textFile = /(?:^|\/)[^/.]+$|\.(?:md|markdown|txt|text)$/i;

export async function importFromLink(
  link: string,
  fetcher: Fetch = (url) => fetch(url),
): Promise<ImportedText[]> {
  const url = parseUrl(link.split("#")[0]);
  const get = async (target: string): Promise<Response> => {
    let response: Response;
    try {
      response = await fetcher(target);
    } catch {
      throw new ImportError(
        "blocked",
        `The site does not allow importing from other sites: ${target}`,
      );
    }
    if (!response.ok) {
      throw new ImportError("notFound", `${response.status}: ${target}`);
    }
    return response;
  };
  const files = await resolveFiles(url, async (target) =>
    (await get(target)).json(),
  );
  if (files.length === 0) {
    throw new ImportError("empty", `No text files found at ${link}`);
  }
  if (files.length > maxFiles) {
    throw new ImportError("tooMany", `More than ${maxFiles} files at ${link}`);
  }
  const texts: ImportedText[] = [];
  for (const file of files) {
    const source = file.content ?? (await (await get(file.url)).text());
    if (source.trim() !== "") {
      // The link the user gave, so that "Update" fetches the latest version
      // (a gist's raw URL is pinned to one revision).
      const origin =
        files.length === 1
          ? link.trim()
          : `${link.trim().split("#")[0]}#${encodeURIComponent(file.name)}`;
      texts.push(fromFile(file.name, source, origin));
    }
  }
  if (texts.length === 0) {
    throw new ImportError("empty", `No text found at ${link}`);
  }
  return texts;
}

/** A text from a file: the title from front matter, else the file name. */
export function fromFile(
  name: string,
  source: string,
  origin: string,
): ImportedText {
  const { title, body } = readFrontMatter(source);
  return {
    title: title ?? fileTitle(name),
    source: body,
    origin,
  };
}

export function fileTitle(name: string): string {
  const base = name.split("/").pop() ?? name;
  return base.replace(/\.(?:md|markdown|txt|text)$/i, "") || base;
}

type RemoteFile = {
  readonly name: string;
  readonly url: string;
  /** Already known content, for gist files that are not truncated. */
  readonly content?: string;
};

function parseUrl(link: string): URL {
  try {
    const url = new URL(link.trim());
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url;
    }
  } catch {
    // Fall through.
  }
  throw new ImportError("notFound", `Not a web address: ${link}`);
}

/** Turns a link into the files to download. Exported for tests. */
export async function resolveFiles(
  url: URL,
  getJson: (url: string) => Promise<any>,
): Promise<RemoteFile[]> {
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.hostname === "gist.github.com" && parts.length >= 1) {
    const id = parts.at(-1)!;
    const gist = await getJson(`https://api.github.com/gists/${id}`);
    return Object.values(gist.files ?? {})
      .map((file: any) => ({
        name: String(file.filename),
        url: String(file.raw_url),
        ...(file.truncated ? {} : { content: String(file.content ?? "") }),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  if (url.hostname === "github.com" && parts.length >= 2) {
    const [owner, repo, kind, ref, ...path] = parts;
    if (kind === "blob" && ref != null) {
      return [
        {
          name: path.join("/"),
          url: `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path.join("/")}`,
        },
      ];
    }
    const api = `https://api.github.com/repos/${owner}/${repo}/contents/${
      kind === "tree" ? path.join("/") : ""
    }${kind === "tree" && ref != null ? `?ref=${encodeURIComponent(ref)}` : ""}`;
    const listing = await getJson(api);
    const entries = Array.isArray(listing) ? listing : [listing];
    return entries
      .filter(
        (entry: any) =>
          entry.type === "file" &&
          entry.download_url &&
          textFile.test(entry.name),
      )
      .map((entry: any) => ({
        name: String(entry.name),
        url: String(entry.download_url),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return [{ name: parts.at(-1) ?? url.hostname, url: url.href }];
}
