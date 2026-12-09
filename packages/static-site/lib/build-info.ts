export type BuildInfo = {
  readonly repositoryUrl: string;
  readonly commit: string;
};

// Defined by webpack's DefinePlugin, see webpack.config.js.
declare const STATIC_SITE_REPOSITORY_URL: string;
declare const STATIC_SITE_COMMIT: string;

export const defaultRepositoryUrl =
  "https://github.com/HeinrichHartmann/keybr.com";

export const buildInfo: BuildInfo = {
  repositoryUrl:
    typeof STATIC_SITE_REPOSITORY_URL !== "undefined"
      ? STATIC_SITE_REPOSITORY_URL
      : defaultRepositoryUrl,
  commit:
    typeof STATIC_SITE_COMMIT !== "undefined" ? STATIC_SITE_COMMIT : "HEAD",
};

export function sourceUrl({ repositoryUrl, commit }: BuildInfo): string {
  return `${repositoryUrl.replace(/\/+$/, "")}/tree/${commit}`;
}
