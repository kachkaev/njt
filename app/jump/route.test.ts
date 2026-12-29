import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, describe, it, mock } from "node:test";

import { GET } from "./route.ts";

type StubbedResponse = { body: string; status?: number };

/**
 * Replaces global `fetch`. Requests to URLs that are not listed fail, like they
 * would without network access.
 */
function stubFetch(responseByUrl: Record<string, StubbedResponse>) {
  return mock.method(globalThis, "fetch", (url: string): Promise<Response> => {
    const response = responseByUrl[url];

    return response
      ? Promise.resolve(
          new Response(response.body, { status: response.status ?? 200 }),
        )
      : Promise.reject(new TypeError(`Unexpected request to ${url}`));
  });
}

async function jump(to: string): Promise<string> {
  const response = await GET(
    new Request(`http://localhost/jump?to=${encodeURIComponent(to)}`),
  );
  assert.equal(response.status, 302);

  return response.headers.get("location") ?? "";
}

/**
 * Package metadata is cached between requests, so every call pretends to be
 * about a new package.
 */
async function jumpWithMetadata(
  destination: string,
  metadata: unknown,
  otherResponseByUrl: Record<string, StubbedResponse> = {},
): Promise<string> {
  const packageName = `package-${randomUUID()}`;
  stubFetch({
    [`https://registry.npmjs.com/${packageName}`]: {
      body: JSON.stringify(metadata),
    },
    ...otherResponseByUrl,
  });

  const location = await jump(`${packageName} ${destination}`);

  return location.replace(packageName, "PACKAGE");
}

const npmFallback = "https://npmjs.com/package/PACKAGE";

afterEach(() => {
  mock.restoreAll();
});

describe("query parsing", () => {
  const locationByQuery = {
    "": "/",
    "   ": "/",
    react: "https://npmjs.com/package/react",
    "  react   y  ": "https://yarnpkg.com/package/react",
    "react y ignored": "https://yarnpkg.com/package/react",
    // Only the first letter of the destination matters
    "react yarn": "https://yarnpkg.com/package/react",
    "react Y": "https://yarnpkg.com/package/react",
    // Unknown destination
    "react z": "https://npmjs.com/package/react",
  };

  for (const [query, location] of Object.entries(locationByQuery)) {
    it(`jumps from "${query}" to ${location}`, async () => {
      assert.equal(await jump(query), location);
    });
  }

  it("jumps to the home page when there is no query", async () => {
    const response = await GET(new Request("http://localhost/jump"));
    assert.equal(response.headers.get("location"), "/");
  });
});

describe("package name clean-up", () => {
  const packageNameByInput = {
    React: "react",
    "@types/react-dom": "@types/react-dom",
    "re\u{200B}act\u{FEFF}": "react",
    "react–dom—a−b": "react-dom-a-b",
    "https://www.npmjs.com/package/@types/react-dom": "@types/react-dom",
    "https://www.npmjs.com/package/@types/react-dom/v/18.0.9":
      "@types/react-dom",
    "https://www.npmjs.com/package/react/v/19.0.0-rc.1": "react",
    "https://www.npmjs.com/package/react?activeTab=versions": "react",
    "https://www.npmjs.com/package/@types/react-dom/v/18.0.9?activeTab=code":
      "@types/react-dom",
    "https://yarnpkg.com/package/@types/react-dom": "@types/react-dom",
    "https://npmx.dev/package/@types/react-dom": "@types/react-dom",
    "https://unpkg.com/browse/react@18.0.9/": "react",
    "https://unpkg.com/browse/react@19.0.0-rc.1/": "react",
    "https://unpkg.com/browse/@types/react-dom@18.0.9/": "@types/react-dom",
  };

  for (const [input, packageName] of Object.entries(packageNameByInput)) {
    it(`turns ${JSON.stringify(input)} into ${packageName}`, async () => {
      assert.equal(
        await jump(`${input} y`),
        `https://yarnpkg.com/package/${packageName}`,
      );
    });
  }
});

describe("characters outside of Latin-1", () => {
  const encodedName = "%D0%B4%D0%BE%D0%BC";

  it("encodes them in package names", async () => {
    stubFetch({});
    assert.equal(await jump("дом"), `https://npmjs.com/package/${encodedName}`);
    assert.equal(
      await jump("дом y"),
      `https://yarnpkg.com/package/${encodedName}`,
    );
    // The request for package metadata fails
    assert.equal(
      await jump("дом g"),
      `https://npmjs.com/package/${encodedName}`,
    );
  });

  it("encodes them in package metadata without encoding the rest twice", async () => {
    assert.equal(
      await jumpWithMetadata("h", { homepage: "https://example.com/дом%20" }),
      `https://example.com/${encodedName}%20`,
    );
  });
});

describe("destinations that only need a package name", () => {
  const locationByDestination = {
    b: "https://bundlephobia.com/result?p=react",
    n: "https://npmjs.com/package/react",
    u: "https://unpkg.com/browse/react/",
    v: "https://npmjs.com/package/react?activeTab=versions",
    x: "https://npmx.dev/package/react",
    y: "https://yarnpkg.com/package/react",
  };

  for (const [destination, location] of Object.entries(locationByDestination)) {
    it(`resolves "${destination}" without requests`, async () => {
      const fetchMock = stubFetch({});
      assert.equal(await jump(`react ${destination}`), location);
      assert.equal(fetchMock.mock.callCount(), 0);
    });
  }
});

describe("destinations in the repository", () => {
  const github = "https://github.com/a/b";
  const gitlab = "https://gitlab.com/a/b";
  const bitbucket = "https://bitbucket.org/a/b";
  const unknownHost = "https://git.example.com/a/b";

  const cases: Array<{
    title: string;
    repository: unknown;
    locationByDestination: Record<string, string>;
  }> = [
    {
      title: "GitHub",
      repository: { url: "git+https://github.com/a/b.git" },
      locationByDestination: {
        c: `${github}/blob/HEAD/CHANGELOG.md`,
        g: github,
        i: `${github}/issues`,
        m: `${github}/pulls`,
        p: `${github}/pulls`,
        r: `${github}/releases`,
        s: github,
        t: `${github}/tags`,
        ".": "https://github.dev/a/b",
      },
    },
    {
      title: "GitHub monorepo",
      repository: {
        url: "git+https://github.com/a/b.git",
        directory: "packages/c",
      },
      locationByDestination: {
        g: github,
        i: `${github}/issues`,
        s: `${github}/tree/master/packages/c`,
      },
    },
    {
      title: "GitHub URL that includes a directory",
      repository: { url: "https://github.com/a/b/tree/main/packages/c" },
      locationByDestination: {
        g: `${github}/tree/main`,
        i: `${github}/issues`,
        p: `${github}/pulls`,
        r: `${github}/releases`,
        s: `${github}/tree/main`,
        t: `${github}/tags`,
        ".": "https://github.dev/a/b",
      },
    },
    {
      title: "GitLab",
      repository: { url: "git+https://gitlab.com/a/b.git" },
      locationByDestination: {
        c: `${gitlab}/blob/HEAD/CHANGELOG.md`,
        g: gitlab,
        i: `${gitlab}/issues`,
        p: `${gitlab}/merge_requests`,
        r: `${gitlab}/-/tags`,
        s: gitlab,
        t: `${gitlab}/-/tags`,
        ".": "https://gitlab.com/-/ide/project/a/b",
      },
    },
    {
      title: "another known host",
      repository: { url: "git+https://bitbucket.org/a/b.git" },
      locationByDestination: {
        c: `${bitbucket}/blob/HEAD/CHANGELOG.md`,
        g: bitbucket,
        i: `${bitbucket}/issues`,
        p: bitbucket,
        r: bitbucket,
        t: bitbucket,
        ".": bitbucket,
      },
    },
    {
      title: "an unknown host with a port",
      repository: { url: "https://git.example.com:8443/a.git/b.git" },
      locationByDestination: { g: "https://git.example.com:8443/a.git/b" },
    },
    {
      title: "an unknown host",
      repository: { url: "https://git.example.com/a/b.git" },
      locationByDestination: {
        g: unknownHost,
        i: `${unknownHost}/issues`,
        p: unknownHost,
        s: unknownHost,
      },
    },
    ...[undefined, {}, { url: 42 }, { url: "" }, { url: "nonsense" }].map(
      (repository) => ({
        title: `unusable repository ${JSON.stringify(repository)}`,
        repository,
        locationByDestination: Object.fromEntries(
          "c g i m p r s t ."
            .split(" ")
            .map((destination) => [destination, npmFallback]),
        ),
      }),
    ),
  ];

  for (const { title, repository, locationByDestination } of cases) {
    for (const [destination, location] of Object.entries(
      locationByDestination,
    )) {
      it(`resolves "${destination}" for ${title}`, async () => {
        assert.equal(
          await jumpWithMetadata(destination, { repository }),
          location,
        );
      });
    }
  }
});

describe("repositories that are not objects", () => {
  const locationByRepository = {
    "github:a/b": "https://github.com/a/b",
    "a/b": "https://github.com/a/b",
    "gitlab:a/b": "https://gitlab.com/a/b",
    "https://github.com/a/b.git": "https://github.com/a/b",
    "git@github.com:a/b.git": "https://github.com/a/b",
    nonsense: npmFallback,
  };

  for (const [repository, location] of Object.entries(locationByRepository)) {
    it(`turns ${repository} into ${location}`, async () => {
      assert.equal(await jumpWithMetadata("g", { repository }), location);
    });
  }
});

describe("repository URLs of unknown hosts", () => {
  const locationByRepositoryUrl = {
    "git+https://git.example.com/a/b.git": "https://git.example.com/a/b",
    "git+https://git.example.com:8443/a/b.git":
      "https://git.example.com:8443/a/b",
    "https://user:token@git.example.com/a/b.git": "https://git.example.com/a/b",
    "git@git.example.com:a/b.git": "https://git.example.com/a/b",
    "git@git.example.com:/a/b.git": "https://git.example.com/a/b",
    "ssh://git@git.example.com/a/b.git": "https://git.example.com/a/b",
    "ssh://git@git.example.com:a/b.git": "https://git.example.com/a/b",
    "ssh://git@git.example.com:2222/a/b.git": "https://git.example.com/a/b",
    "git+ssh://git@git.example.com:2222/a/b.git": "https://git.example.com/a/b",
    "git://git.example.com:9418/a/b.git": "https://git.example.com/a/b",
    // The host may not support HTTPS
    // eslint-disable-next-line unicorn/prefer-https -- intentional
    "http://git.example.com/a/b.git": "http://git.example.com/a/b",
    "file:///a/b": npmFallback,
  };

  for (const [url, location] of Object.entries(locationByRepositoryUrl)) {
    it(`turns ${url} into ${location}`, async () => {
      assert.equal(
        await jumpWithMetadata("g", { repository: { url } }),
        location,
      );
    });
  }
});

describe("changelog on GitHub", () => {
  const metadata = { repository: { url: "https://github.com/a/b" } };
  const contentsUrl = "https://api.github.com/repos/a/b/contents";

  it("picks the first matching file", async () => {
    const body = JSON.stringify([
      { name: "old-changelog.md", html_url: "https://github.com/old" },
      { name: "changelog" },
      { name: "CHANGELOG.txt", html_url: "https://github.com/first" },
      { name: "changelog.md", html_url: "https://github.com/second" },
    ]);
    assert.equal(
      await jumpWithMetadata("c", metadata, { [contentsUrl]: { body } }),
      "https://github.com/first",
    );
  });

  it("guesses the location when there is no matching file", async () => {
    assert.equal(
      await jumpWithMetadata("c", metadata, { [contentsUrl]: { body: "[]" } }),
      "https://github.com/a/b/blob/HEAD/CHANGELOG.md",
    );
  });

  it("guesses the location when GitHub limits the rate", async () => {
    const body = JSON.stringify({ message: "API rate limit exceeded" });
    assert.equal(
      await jumpWithMetadata("c", metadata, {
        [contentsUrl]: { body, status: 403 },
      }),
      "https://github.com/a/b/blob/HEAD/CHANGELOG.md",
    );
  });
});

describe("homepage", () => {
  for (const destination of ["h", "w", "d"]) {
    it(`resolves "${destination}"`, async () => {
      assert.equal(
        await jumpWithMetadata(destination, {
          homepage: "https://example.com",
        }),
        "https://example.com/",
      );
    });
  }

  it("falls back to npm when missing or unusable", async () => {
    assert.equal(await jumpWithMetadata("h", {}), npmFallback);
    assert.equal(await jumpWithMetadata("h", { homepage: "" }), npmFallback);
    assert.equal(await jumpWithMetadata("h", { homepage: [] }), npmFallback);
  });

  it("falls back to npm when not an http(s) URL", async () => {
    for (const homepage of [
      "example.com/x",
      "/x",
      "//example.com",
      "ftp://example.com",
      "data:text/html,x",
    ]) {
      assert.equal(await jumpWithMetadata("h", { homepage }), npmFallback);
    }
  });
});

describe("issues", () => {
  const repository = { url: "https://github.com/a/b" };

  it("prefers the bugs field", async () => {
    const url = "https://example.com/bugs";
    assert.equal(await jumpWithMetadata("i", { repository, bugs: url }), url);
    assert.equal(
      await jumpWithMetadata("i", { repository, bugs: { url } }),
      url,
    );
  });

  it("falls back to the repository", async () => {
    for (const bugs of [
      undefined,
      // eslint-disable-next-line unicorn/no-null -- can be found in JSON
      null,
      "",
      { email: "a@example.com" },
      "example.com/x",
      { url: "example.com/x" },
      { url: "mailto:a@example.com" },
    ]) {
      assert.equal(
        await jumpWithMetadata("i", { repository, bugs }),
        "https://github.com/a/b/issues",
      );
    }
  });
});

describe("package metadata requests", () => {
  it("falls back to npm when the request fails", async () => {
    stubFetch({});
    assert.equal(
      await jump("offline-package g"),
      "https://npmjs.com/package/offline-package",
    );
  });

  it("falls back to npm when the package does not exist and remembers that", async () => {
    const fetchMock = stubFetch({
      "https://registry.npmjs.com/missing-package": {
        body: JSON.stringify({ error: "Not found" }),
        status: 404,
      },
    });
    const location = "https://npmjs.com/package/missing-package";
    assert.equal(await jump("missing-package g"), location);
    assert.equal(await jump("missing-package g"), location);
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it("reuses the response", async () => {
    const fetchMock = stubFetch({
      "https://registry.npmjs.com/cached-package": {
        body: JSON.stringify({ homepage: "https://example.com" }),
      },
    });
    assert.equal(await jump("cached-package h"), "https://example.com/");
    assert.equal(await jump("cached-package h"), "https://example.com/");
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it("retries after a response that is not JSON", async () => {
    const fetchMock = stubFetch({
      "https://registry.npmjs.com/flaky-package": {
        body: "<html>Bad gateway</html>",
        status: 502,
      },
    });
    await jump("flaky-package h");
    await jump("flaky-package h");
    assert.equal(fetchMock.mock.callCount(), 2);
  });
});
