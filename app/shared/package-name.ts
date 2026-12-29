/**
 * Turns what people type or paste (including links to package pages) into a
 * package name.
 */
export function normalizePackageName(rawPackageName: string): string {
  return rawPackageName
    .replaceAll(/\p{Cf}/gu, "") // remove invisible Unicode format chars that can be pasted into package names
    .toLowerCase()
    .replace("https://www.npmjs.com/package/", "") // https://www.npmjs.com/package/@types/react-dom
    .replaceAll(/[–—−]/g, "-") // package names with misc dashes (not hyphens)
    .replace(/\?activetab=\w+$/, "") // https://www.npmjs.com/package/@types/react-dom?activeTab=versions
    .replace(/\/v\/[\w.-]+/, "") // https://www.npmjs.com/package/@types/react-dom/v/18.0.9
    .replace("https://yarnpkg.com/package/", "") // https://yarnpkg.com/package/@types/react-dom
    .replace("https://npmx.dev/package/", "") // https://npmx.dev/package/react or /package/@types/react-dom
    .replace(
      /^https:\/\/unpkg.com\/browse\/(@?[\w.-]+(?:\/[\w.-]+)?)@[\w.-]+\/$/, // https://unpkg.com/browse/@types/react-dom@18.0.9/
      "$1",
    );
}
