# Working on `njt`

This guide is for both people and coding agents.
What `njt` does and how to use it is covered in [README.md](README.md).

## Structure

- `app/` is the website, a private Next.js app hosted by Vercel.
  - `app/jump/route.ts` is the `/jump` endpoint, which all `njt` interfaces rely on.
    It splits the query into a package name and a destination, then redirects.
  - `app/shared/destinations.ts` lists destinations and picks the URL to jump to.
    Only the first letter of the destination matters.
    When a destination is unknown or can’t be resolved, `njt` jumps to the package page on npm.
  - `app/shared/package-name.ts`, `package-metadata.ts` and `repo-url.ts` contain the steps that destinations share.
  - `app/page.tsx` and `app/page/` are the home page.
- `cli/` is the `njt` package on npm, which is released separately.
  It opens a `/jump` URL in the browser after replacing `.` with the name from the nearest `package.json`.
  New destinations thus work without a new release, but the help text needs one.
  `cli/README.md` is a git-ignored copy that is made when packing; edit the root `README.md` instead.

## Adding or changing a destination

1.  Edit `destinationConfigs` in `app/shared/destinations.ts`.
1.  Cover the new behaviour in `app/jump/route.test.ts`.
1.  Describe the destination in `README.md`, `cli/cli.js` and `app/page/available-destinations.tsx`.
    `pnpm test` fails if a keyword is missing from one of them, but it does not compare the wording.

Don’t import `app/shared/destinations.ts` from client components: that would send server-only libraries to the browser.

## Commands

- `pnpm dev` starts the website locally
- `pnpm test` runs tests
- `pnpm lint` checks formatting, code style and types
- `pnpm fix` applies automatic fixes

## Tests

Tests run in plain Node.js (`node --test`), which has two consequences:

- Local imports in files that tests reach need an extension: `./destinations.ts`, not `./destinations`.
- `.tsx` files can’t be tested this way, so keep logic worth testing in `.ts` files.

Tests replace `fetch`, so they don’t need network access.
The ones under _known bugs_ in `app/jump/route.test.ts` describe what happens now rather than what should happen.
Update them when fixing a bug.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
