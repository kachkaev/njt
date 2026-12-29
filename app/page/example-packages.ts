export const exampleDestinations = [
  { keyword: "", remark: "no specified destination" },
  { keyword: "h", remark: "homepage" },
  { keyword: "s", remark: "source" },
  { keyword: "r", remark: "releases" },
  { keyword: "x", remark: "npmx" },
  { keyword: "y", remark: "yarn" },
] as const;

type ExampleDestinationKeyword =
  (typeof exampleDestinations)[number]["keyword"];

export type ExamplePackage = {
  name: string;
  urlByDestination: Record<ExampleDestinationKeyword, string>;
};

export const examplePackages: readonly [ExamplePackage, ...ExamplePackage[]] = [
  {
    name: "prettier",
    urlByDestination: {
      "": "https://www.npmjs.com/package/prettier",
      h: "https://prettier.io",
      s: "https://github.com/prettier/prettier",
      r: "https://github.com/prettier/prettier/releases",
      x: "https://npmx.dev/package/prettier",
      y: "https://yarnpkg.com/package/prettier",
    },
  },
  {
    name: "typescript",
    urlByDestination: {
      "": "https://www.npmjs.com/package/typescript",
      h: "https://www.typescriptlang.org",
      s: "https://github.com/microsoft/TypeScript",
      r: "https://github.com/microsoft/TypeScript/releases",
      x: "https://npmx.dev/package/typescript",
      y: "https://yarnpkg.com/package/typescript",
    },
  },
  {
    name: "react",
    urlByDestination: {
      "": "https://www.npmjs.com/package/react",
      h: "https://react.dev",
      s: "https://github.com/react/react/tree/main/packages/react",
      r: "https://github.com/react/react/releases",
      x: "https://npmx.dev/package/react",
      y: "https://yarnpkg.com/package/react",
    },
  },
  {
    name: "tailwindcss",
    urlByDestination: {
      "": "https://www.npmjs.com/package/tailwindcss",
      h: "https://tailwindcss.com",
      s: "https://github.com/tailwindlabs/tailwindcss/tree/main/packages/tailwindcss",
      r: "https://github.com/tailwindlabs/tailwindcss/releases",
      x: "https://npmx.dev/package/tailwindcss",
      y: "https://yarnpkg.com/package/tailwindcss",
    },
  },
];
