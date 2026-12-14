import { test } from "node:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { MemoryRouter } from "react-router";
import { equal, isNotNull, isNull } from "rich-assert";
import { addText, listTexts } from "./custom-library.ts";
import { CustomShelf } from "./CustomShelf.tsx";

test.beforeEach(async () => {
  localStorage.clear();
  await new Promise((resolve) => {
    const request = indexedDB.deleteDatabase("static-site-custom");
    request.onsuccess = request.onerror = request.onblocked = resolve;
  });
});

test.afterEach(() => {
  cleanup();
});

function renderShelf(fetcher: (url: string) => Promise<Response>) {
  return render(
    <IntlProvider locale="en">
      <MemoryRouter>
        <CustomShelf fetcher={fetcher} confirm={() => true} />
      </MemoryRouter>
    </IntlProvider>,
  );
}

test("import from a link, update it, report blocked sites, delete", async () => {
  let version = 1;
  const r = renderShelf(async (url) => {
    if (url === "https://example.com/rain.md") {
      return new Response(`---\ntitle: Rain\n---\nVersion ${version}.`);
    }
    throw new TypeError("Failed to fetch");
  });
  isNotNull(await r.findByText(/No texts yet/));
  isNotNull(r.getByText(/stored only in this browser/));
  await userEvent.click(r.getByRole("button", { name: "Import…" }));
  const link = r.getByRole("textbox", { name: "From a link" });

  await userEvent.type(link, "https://www.gutenberg.org/pg11.txt");
  await userEvent.click(r.getByRole("button", { name: "Import" }));
  isNotNull(await r.findByText(/does not let other sites read its files/));

  await userEvent.clear(link);
  await userEvent.type(link, "https://example.com/rain.md");
  await userEvent.click(r.getByRole("button", { name: "Import" }));
  isNotNull(await r.findByText("1 added to the Custom shelf."));
  isNotNull(r.getByRole("button", { name: /Rain/ }));
  equal((await listTexts())[0].source, "Version 1.");

  version = 2;
  await userEvent.click(r.getByRole("button", { name: "Update" }));
  isNotNull(await r.findByText("Rain is up to date."));
  equal((await listTexts())[0].source, "Version 2.");

  await userEvent.click(r.getByRole("button", { name: "Remove" }));
  await waitFor(() => isNull(r.queryByRole("button", { name: /Rain/ })));
  equal((await listTexts()).length, 0);
});

test("copy the whole source of a text", async () => {
  await addText({ title: "Rain", source: "# Rain\n\nIt rains.", origin: null });
  let copied = "";
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (text: string) => void (copied = text) },
  });
  const r = renderShelf(async () => new Response(""));
  await userEvent.click(await r.findByRole("button", { name: "Copy" }));
  equal(copied, "# Rain\n\nIt rains.");
  isNotNull(await r.findByText(/Copied Rain/));
});

test("import from files", async () => {
  const r = renderShelf(async () => new Response(""));
  await userEvent.click(await r.findByRole("button", { name: "Import…" }));
  await userEvent.upload(r.getByLabelText("From a file"), [
    new File(["# One\n\nFirst."], "one.md", { type: "text/markdown" }),
    new File(["Second."], "two.txt", { type: "text/plain" }),
  ]);
  isNotNull(await r.findByText("2 added to the Custom shelf."));
  isNotNull(r.getByRole("button", { name: /one/ }));
  isNotNull(r.getByRole("button", { name: /two/ }));
  // Files have no link, so they cannot be updated.
  isNull(r.queryByRole("button", { name: "Update" }));
});
