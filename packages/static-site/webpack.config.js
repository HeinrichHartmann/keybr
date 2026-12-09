// Webpack config of the static build. It is derived from the upstream browser
// config at build time, so that loaders and rules added upstream apply here
// too. See design decisions D4, D5 and D9.

import { join } from "node:path";
import MiniCssExtractPlugin from "mini-css-extract-plugin";
import webpack from "webpack";
import configs from "../../webpack.config.js";
import { StaticHtmlPlugin } from "./scripts/html-plugin.js";
import { currentCommit, defaultRepositoryUrl } from "./scripts/source-state.js";

const upstream = configs.find(({ name }) => name === "browser");
const root = upstream.context;
const dev = (process.env.NODE_ENV || "production") === "development";
const name = dev ? "[name]" : "[contenthash:16]";

const dropped = new Set([
  "ManifestPlugin",
  "CompressionPlugin",
  "BundleAnalyzerPlugin",
  "MiniCssExtractPlugin",
]);

export default {
  ...upstream,
  name: "static-site",
  entry: {
    static: "./packages/static-site/lib/entry.ts",
  },
  output: {
    ...upstream.output,
    path: join(root, "packages", "static-site", "build"),
    clean: true,
    publicPath: "auto",
    filename: `assets/${name}.js`,
    chunkFilename: `assets/${name}.js`,
    assetModuleFilename: `assets/${name}[ext]`,
  },
  plugins: [
    ...upstream.plugins.filter(
      (plugin) => !dropped.has(plugin.constructor.name),
    ),
    new MiniCssExtractPlugin({
      filename: `assets/${name}.css`,
      chunkFilename: `assets/${name}.css`,
      ignoreOrder: true,
    }),
    new webpack.DefinePlugin({
      STATIC_SITE_REPOSITORY_URL: JSON.stringify(defaultRepositoryUrl),
      STATIC_SITE_COMMIT: JSON.stringify(currentCommit()),
    }),
    new StaticHtmlPlugin({
      entry: "static",
      faviconIco: join(root, "root", "public", "favicon.ico"),
    }),
  ],
};
