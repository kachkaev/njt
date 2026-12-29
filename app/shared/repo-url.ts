import hostedGitInfo from "hosted-git-info";

import { getPackageMetadata } from "./package-metadata.ts";

// Inspired by https://github.com/npm/cli/blob/0a0fdff3edca1ea2f0a2d87a0568751f369fd0c4/lib/repo.js#L37-L50
function handleUnknownHostedUrl(url: string): string | undefined {
  try {
    const idx = url.indexOf("@");
    const fixedUrl =
      idx === -1 ? url : url.slice(idx + 1).replace(/:(\D+)/, "/$1");
    const parsedUrl = new URL(fixedUrl);
    const protocol = parsedUrl.protocol === "https:" ? "https:" : "http:";

    return `${protocol}//${parsedUrl.host || ""}${(
      parsedUrl.pathname || ""
    ).replace(/\.git$/, "")}`;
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
