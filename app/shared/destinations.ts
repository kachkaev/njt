import { getPackageMetadata } from "./package-metadata.ts";
import { normalizePackageName } from "./package-name.ts";
import { getRepoUrl, isGitHub, isGitLab } from "./repo-url.ts";

type DestinationConfig = {
  keywords: string[];
  generateUrl: (
    packageName: string,
  ) => Promise<string | undefined> | string | undefined;
};

function generateNpmUrl(packageName: string): string {
  return `https://npmjs.com/package/${packageName}`;
}

const destinationConfigs: DestinationConfig[] = [
  {
    keywords: ["b"],
    generateUrl: (packageName) =>
      `https://bundlephobia.com/result?p=${packageName}`,
  },
  {
    keywords: ["c"],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName);

      if (!repoUrl) {
        return;
      }

      const [, githubOwner, githubRepo] =
        /^https:\/\/github\.com\/([^/]+)\/([^/]+).*/i.exec(repoUrl) ?? [];

      // Covers GitHub repos
      if (githubOwner && githubRepo) {
        const apiUrl = `https://api.github.com/repos/${githubOwner}/${githubRepo}/contents`;

        let contents: Array<Record<string, unknown>> = [];
        try {
          const response = await fetch(apiUrl);
          const body: unknown = await response.json();
          // Errors (e.g. when the rate limit is exceeded) are objects
          if (Array.isArray(body)) {
            // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- TODO: replace with zod
            contents = body as typeof contents;
          }
        } catch {
          // noop
        }

        for (const item of contents) {
          if (
            typeof item["name"] === "string" &&
            /^changelog/i.test(item["name"]) &&
            typeof item["html_url"] === "string"
          ) {
            return item["html_url"];
          }
        }
      }

      // Fallback even if was not found above
      return `${repoUrl}/blob/HEAD/CHANGELOG.md`;
    },
  },
  {
    keywords: ["g"],
    generateUrl: async (packageName) => {
      return await getRepoUrl(packageName, {
        skipDirectoryTrimming: true,
      });
    },
  },
  {
    keywords: ["h", "w", "d"],
    generateUrl: async (packageName) => {
      // Reference implementation: https://github.com/npm/cli/blob/latest/lib/docs.js
      const { homepage } = await getPackageMetadata(packageName);

      return homepage;
    },
  },
  {
    keywords: ["i"],
    generateUrl: async (packageName) => {
      // Reference implementation: https://github.com/npm/cli/blob/latest/lib/bugs.js
      const { bugsUrl } = await getPackageMetadata(packageName);
      if (bugsUrl) {
        return bugsUrl;
      }
      const repoUrl = await getRepoUrl(packageName);

      if (repoUrl) {
        return `${repoUrl}/issues`;
      }

      return repoUrl;
    },
  },
  {
    keywords: ["n", ""],
    generateUrl: generateNpmUrl,
  },
  {
    keywords: ["p", "m"],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName);
      if (repoUrl && isGitHub(repoUrl)) {
        return `${repoUrl}/pulls`;
      }
      if (repoUrl && isGitLab(repoUrl)) {
        return `${repoUrl}/merge_requests`;
      }

      return repoUrl;
    },
  },
  {
    keywords: ["r"],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName);
      if (repoUrl && isGitHub(repoUrl)) {
        return `${repoUrl}/releases`;
      }
      if (repoUrl && isGitLab(repoUrl)) {
        return `${repoUrl}/-/tags`;
      }

      return repoUrl;
    },
  },
  {
    keywords: ["s"],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName, {
        skipDirectoryTrimming: true,
      });
      const { repositoryDirectory } = await getPackageMetadata(packageName);
      if (repoUrl && repositoryDirectory !== undefined) {
        return `${repoUrl}/tree/master/${repositoryDirectory}`;
      }

      return repoUrl;
    },
  },
  {
    keywords: ["t"],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName);
      if (repoUrl && isGitHub(repoUrl)) {
        return `${repoUrl}/tags`;
      }
      if (repoUrl && isGitLab(repoUrl)) {
        return `${repoUrl}/-/tags`;
      }

      return repoUrl;
    },
  },
  {
    keywords: ["v"],
    generateUrl: (packageName) =>
      `https://npmjs.com/package/${packageName}?activeTab=versions`,
  },
  {
    keywords: ["u"],
    generateUrl: (packageName) => `https://unpkg.com/browse/${packageName}/`,
  },
  {
    keywords: ["x"],
    generateUrl: (packageName) => `https://npmx.dev/package/${packageName}`,
  },
  {
    keywords: ["y"],
    generateUrl: (packageName) => `https://yarnpkg.com/package/${packageName}`,
  },
  {
    keywords: ["."],
    generateUrl: async (packageName) => {
      const repoUrl = await getRepoUrl(packageName);

      if (repoUrl && isGitHub(repoUrl)) {
        return repoUrl.replace("://github.com", "://github.dev");
      }

      if (repoUrl && isGitLab(repoUrl)) {
        return repoUrl.replace("://gitlab.com", "://gitlab.com/-/ide/project");
      }

      return repoUrl;
    },
  },
];

export const destinationKeywords: string[] = destinationConfigs.flatMap(
  ({ keywords }) => keywords,
);

const destinationConfigByKeyword: Record<string, DestinationConfig> = {};

for (const destinationConfig of destinationConfigs) {
  for (const keyword of destinationConfig.keywords) {
    if (Object.hasOwn(destinationConfigByKeyword, keyword)) {
      throw new Error(
        `Keyword ${keyword} is used in more than one destination`,
      );
    }
    destinationConfigByKeyword[keyword] = destinationConfig;
  }
}

/**
 * Makes the URL safe for the `location` header, which only accepts Latin-1.
 * Throws if the URL is not absolute.
 */
function encodeUrl(url: string): string {
  return new URL(url).href;
}

/**
 * Returns the URL to jump to. Falls back to the package page on npm if the
 * destination is unknown, not available for this package or fails to resolve.
 */
export async function resolveDestination(
  rawPackageName: string,
  rawDestination = "",
): Promise<string> {
  const packageName = normalizePackageName(rawPackageName);
  const keyword = rawDestination[0]?.toLowerCase() ?? "";

  try {
    const url =
      await destinationConfigByKeyword[keyword]?.generateUrl(packageName);
    if (url) {
      return encodeUrl(url);
    }
  } catch {
    // npm registry is not available or the URL is malformed
  }

  return encodeUrl(generateNpmUrl(packageName));
}
