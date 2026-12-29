import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // One network request fewer, which is worth it for as little CSS as we have
    inlineCss: true,

    // Use the JS API of TypeScript 6, which `typescript` is an alias for in
    // package.json. `tsc` in `pnpm lint:tsc` is TypeScript 7 (`@typescript/native`).
    useTypeScriptCli: false,
  },

  productionBrowserSourceMaps: true,

  reactCompiler: true,
  reactStrictMode: true,

  // Types are checked by `pnpm lint:tsc` on CI, so builds do not repeat that
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
