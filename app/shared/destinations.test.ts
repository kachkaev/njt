import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

import { destinationKeywords } from "./destinations.ts";

/**
 * Destinations are described in a few places by hand because the wording and
 * the markup differ. This makes sure that none of them is forgotten.
 */
describe("descriptions of destinations", () => {
  const keywordPatternByFile = {
    "README.md": /`([^`\s]{1,2})` (?:→|for )/g,
    "app/page/available-destinations.tsx": /keyword: "(\S+)"/g,
    "cli/cli.js": /green\('(\S+)'\)\} (?:→|for )/g,
  };

  const expectedKeywords = new Set(destinationKeywords);
  expectedKeywords.delete(""); // same as "n"

  for (const [file, keywordPattern] of Object.entries(keywordPatternByFile)) {
    it(`match the implementation in ${file}`, async () => {
      const contents = await readFile(
        new URL(`../../${file}`, import.meta.url),
        "utf8",
      );
      const keywords = new Set(
        Array.from(contents.matchAll(keywordPattern), ([, keyword]) => keyword),
      );
      assert.deepEqual(keywords, expectedKeywords);
    });
  }
});
