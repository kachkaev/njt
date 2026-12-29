import { LRUCache } from "lru-cache";

/**
 * The parts of a package’s registry entry that destinations rely on. The entry
 * comes from what package authors put into package.json, so anything can be
 * missing or malformed.
 */
export type PackageMetadata = {
  bugsUrl: string | undefined;
  homepage: string | undefined;
  repositoryDirectory: string | undefined;
  repositoryUrl: string | undefined;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getString(value: unknown, key: string): string | undefined {
  const result = isRecord(value) ? value[key] : undefined;

  return typeof result === "string" ? result : undefined;
}

/**
 * Ignores values that can’t be opened in a browser as is, e.g. `example.com` or
 * `mailto:a@example.com`.
 */
function pickHttpUrl(value: string | undefined): string | undefined {
  const protocol = value && URL.parse(value)?.protocol;

  return protocol === "http:" || protocol === "https:" ? value : undefined;
}

function parsePackageMetadata(registryEntry: unknown): PackageMetadata {
  const { bugs, repository } = isRecord(registryEntry) ? registryEntry : {};

  return {
    bugsUrl: pickHttpUrl(
      typeof bugs === "string" ? bugs : getString(bugs, "url"),
    ),
    homepage: pickHttpUrl(getString(registryEntry, "homepage")),
    repositoryDirectory: getString(repository, "directory"),
    repositoryUrl:
      typeof repository === "string"
        ? repository
        : getString(repository, "url"),
  };
}

const packageMetadataCache = new LRUCache<string, PackageMetadata>({
  max: 10_000,
  ttl: 1000 * 60,
});

export async function getPackageMetadata(
  packageName: string,
): Promise<PackageMetadata> {
  const cachedPackageMetadata = packageMetadataCache.get(packageName);
  if (cachedPackageMetadata) {
    return cachedPackageMetadata;
  }

  const response = await fetch(`https://registry.npmjs.com/${packageName}`);
  const packageMetadata = parsePackageMetadata(await response.json());
  packageMetadataCache.set(packageName, packageMetadata);

  return packageMetadata;
}
