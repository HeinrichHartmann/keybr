import { test } from "node:test";
import { deepEqual, equal, rejects } from "rich-assert";
import {
  fileTitle,
  fromFile,
  ImportError,
  importFromLink,
  resolveFiles,
} from "./text-import.ts";

function fakeFetch(routes: Record<string, unknown>) {
  const requested: string[] = [];
  const fetcher = async (url: string) => {
    requested.push(url);
    if (!(url in routes)) {
      return new Response("missing", { status: 404 });
    }
    const body = routes[url];
    if (body instanceof Error) throw body;
    return new Response(typeof body === "string" ? body : JSON.stringify(body));
  };
  return { fetcher, requested };
}

test("GitHub page links become API or raw links", async () => {
  const listed: string[] = [];
  const getJson = async (url: string) => {
    listed.push(url);
    return [
      { type: "file", name: "b.md", download_url: "https://raw/b.md" },
      { type: "file", name: "a.txt", download_url: "https://raw/a.txt" },
      { type: "file", name: "tar", download_url: "https://raw/tar" },
      { type: "file", name: "logo.png", download_url: "https://raw/logo.png" },
      { type: "dir", name: "sub", download_url: null },
    ];
  };
  deepEqual(
    await resolveFiles(
      new URL("https://github.com/me/texts/blob/main/man/tar.md"),
      getJson,
    ),
    [
      {
        name: "man/tar.md",
        url: "https://raw.githubusercontent.com/me/texts/main/man/tar.md",
      },
    ],
  );
  deepEqual(
    (
      await resolveFiles(
        new URL("https://github.com/me/texts/tree/main/man"),
        getJson,
      )
    ).map(({ name }) => name),
    ["a.txt", "b.md", "tar"],
  );
  await resolveFiles(new URL("https://github.com/me/texts"), getJson);
  deepEqual(listed, [
    "https://api.github.com/repos/me/texts/contents/man?ref=main",
    "https://api.github.com/repos/me/texts/contents/",
  ]);
  deepEqual(
    await resolveFiles(new URL("https://example.com/poems/rain.txt"), getJson),
    [{ name: "rain.txt", url: "https://example.com/poems/rain.txt" }],
  );
});

test("a gist imports each file, with the link as origin", async () => {
  const { fetcher, requested } = fakeFetch({
    "https://api.github.com/gists/abc123": {
      files: {
        "two.md": {
          filename: "two.md",
          raw_url: "https://gist/raw/1/two.md",
          truncated: false,
          content: "---\ntitle: Second\n---\n# Two\n\nText two.",
        },
        "one.txt": {
          filename: "one.txt",
          raw_url: "https://gist/raw/1/one.txt",
          truncated: true,
        },
      },
    },
    "https://gist/raw/1/one.txt": "Text one.",
  });
  const texts = await importFromLink(
    "https://gist.github.com/me/abc123",
    fetcher,
  );
  deepEqual(texts, [
    {
      title: "one",
      source: "Text one.",
      origin: "https://gist.github.com/me/abc123#one.txt",
    },
    {
      title: "Second",
      source: "# Two\n\nText two.",
      origin: "https://gist.github.com/me/abc123#two.md",
    },
  ]);
  // Only the truncated file is downloaded.
  equal(requested.length, 2);
  // Updating one text re-resolves the gist, not the pinned raw URL.
  const again = await importFromLink(
    "https://gist.github.com/me/abc123#two.md",
    fetcher,
  );
  equal(again[1].origin, "https://gist.github.com/me/abc123#two.md");
});

test("a site that refuses cross-site reads is reported as blocked", async () => {
  const { fetcher } = fakeFetch({
    "https://www.gutenberg.org/pg11.txt": new TypeError("Failed to fetch"),
  });
  await rejects(
    importFromLink("https://www.gutenberg.org/pg11.txt", fetcher),
    (error: unknown) =>
      error instanceof ImportError && error.reason === "blocked",
  );
  await rejects(
    importFromLink("not a link", fetcher),
    (error: unknown) =>
      error instanceof ImportError && error.reason === "notFound",
  );
  await rejects(
    importFromLink("https://example.com/missing.txt", fetcher),
    (error: unknown) =>
      error instanceof ImportError && error.reason === "notFound",
  );
});

test("titles come from front matter or the file name", () => {
  equal(fileTitle("man/tar.1.md"), "tar.1");
  equal(fileTitle("notes"), "notes");
  deepEqual(fromFile("a.md", "# Hi\n\nThere.", "x"), {
    title: "a",
    source: "# Hi\n\nThere.",
    origin: "x",
  });
  equal(
    fromFile("a.md", '---\ntitle: "Quoted"\n---\nBody', "").title,
    "Quoted",
  );
});
