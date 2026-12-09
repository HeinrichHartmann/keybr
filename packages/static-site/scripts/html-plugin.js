// A webpack plugin that emits `index.html` with relative references, and
// copies the favicon.ico, since there is no server to render the page.

import { readFileSync } from "node:fs";
import webpack from "webpack";

const {
  Compilation,
  sources: { RawSource },
} = webpack;

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export class StaticHtmlPlugin {
  constructor({ entry, faviconIco, title = "Typing practice" }) {
    this.options = { entry, faviconIco, title };
  }

  apply(compiler) {
    const pluginName = this.constructor.name;
    compiler.hooks.thisCompilation.tap(pluginName, (compilation) => {
      compilation.hooks.processAssets.tap(
        {
          name: pluginName,
          stage: Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL,
        },
        () => {
          compilation.fileDependencies.add(this.options.faviconIco);
          compilation.emitAsset(
            "favicon.ico",
            new RawSource(readFileSync(this.options.faviconIco)),
          );
          compilation.emitAsset(
            "index.html",
            new RawSource(renderHtml(compilation, this.options)),
          );
        },
      );
    });
  }
}

function renderHtml(compilation, { entry, title }) {
  const files = compilation.entrypoints
    .get(entry)
    .getFiles()
    .filter((file) => !file.endsWith(".map"));
  const css = files.filter((file) => file.endsWith(".css"));
  const js = files.filter((file) => file.endsWith(".js"));
  const favicon = (size) => {
    const name = `favicon-${size}.png`;
    const asset = compilation
      .getAssets()
      .find(({ info }) => info.sourceFilename?.endsWith(`/${name}`));
    if (asset == null) {
      throw new Error(`Favicon asset [${name}] not found`);
    }
    return asset.name;
  };
  const lines = [
    "<!doctype html>",
    '<html lang="en" dir="ltr">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex">',
    `<title>${escapeHtml(title)}</title>`,
    '<link rel="icon" href="favicon.ico" sizes="any">',
    `<link rel="icon" type="image/png" sizes="16x16" href="${favicon("16x16")}">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${favicon("32x32")}">`,
    `<link rel="icon" type="image/png" sizes="96x96" href="${favicon("96x96")}">`,
    ...css.map((file) => `<link rel="stylesheet" href="${file}">`),
    ...js.map((file) => `<script defer src="${file}"></script>`),
    "</head>",
    "<body>",
    "</body>",
    "</html>",
    "",
  ];
  return lines.join("\n");
}
