import hostedGitInfo from "hosted-git-info";

import { getPackageMetadata } from "./package-metadata.ts";

/**
 * Turns a repository URL into a web page URL when the host is not known to
 * `hosted-git-info`. SSH and Git ports are dropped because they don’t serve web
 * pages.
 *
 * Inspired by https://github.com/npm/cli/blob/latest/lib/commands/repo.js
 */
function handleUnknownHostedUrl(url: string): string | undefined {
  try {
    const { protocol, host, hostname, pathname } = new URL(
      url
        .replace(/^git\+/, "")
        // git@host:a/b.git or ssh://git@host:a/b.git (but not ssh://git@host:2222/a/b.git)
        .replace(/^(?:ssh:\/\/)?([^/:@]+@[^/:]+):(?!\d+\/)\/?/, "ssh://$1/"),
    );
    if (!hostname) {
      return undefined;
    }

    const path = pathname.replace(/\.git$/, "");

    return protocol === "http:" || protocol === "https:"
      ? `${protocol}//${host}${path}`
      : `https://${hostname}${path}`;
  } catch {
    return undefined;
  }
}

export async function getRepoUrl(
  packageName: string,
  { skipDirectoryTrimming }: { skipDirectoryTrimming?: boolean } = {},
): Promise<string | undefined> {
  // Reference implementation: https://github.com/npm/cli/blob/latest/lib/repo.js
  const { repositoryUrl: rawUrl } = await getPackageMetadata(packageName);
  if (!rawUrl) {
    return undefined;
  }
  const info = hostedGitInfo.fromUrl(rawUrl);
  let result = info ? info.browse() : handleUnknownHostedUrl(rawUrl);

  // Some packages (e.g. babel and babel-cli) mistakenly specify repository URL with directory. It needs to be trimmed
  if (!skipDirectoryTrimming && result) {
    result = result.replace(
      /^https:\/\/github\.com\/([^/]+)\/([^/]+).*/i,
      "https://github.com/$1/$2",
    );
  }

  return result;
}

export function isGitHub(url: string): boolean {
  return url.includes("://github.com");
}

export function isGitLab(url: string): boolean {
  return url.includes("://gitlab.com");
}
