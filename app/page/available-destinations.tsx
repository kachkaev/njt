import * as React from "react";

import { cn } from "../shared/cn";
import { ExternalLink } from "../shared/external-link";
import { ClickableCode } from "./clickable-code";

type Destination = {
  keyword: string;
  aliases?: Array<{ keyword: string; remark: React.ReactNode }>;
  info: React.ReactNode;
};

// When updating, remember to reflect changes in README.md, cli/cli.js and
// app/shared/destinations.ts
const destinations: Destination[] = [
  {
    keyword: "b",
    info: (
      <>
        package cost estimation on{" "}
        <ExternalLink href="https://bundlephobia.com" />
      </>
    ),
  },
  {
    keyword: "c",
    info: "changelog",
  },
  {
    keyword: "g",
    info: <>github (gitlab, etc.) repository root</>,
  },
  {
    keyword: "h",
    aliases: [
      { keyword: "w", remark: <>for&nbsp;website</> },
      { keyword: "d", remark: <>for&nbsp;docs</> },
    ],
    info: "homepage",
  },
  {
    keyword: "i",
    info: <>issues</>,
  },
  {
    keyword: "n",
    info: (
      <>
        package info on <ExternalLink href="https://www.npmjs.com" />
      </>
    ),
  },
  {
    keyword: "p",
    aliases: [{ keyword: "m", remark: <>for&nbsp;merge requests</> }],
    info: "pull requests",
  },
  {
    keyword: "r",
    info: "list of github releases",
  },
  {
    keyword: "s",
    info: (
      <>
        source (often same as repository root, but can be its&nbsp;subdirectory
        in&nbsp;case of a&nbsp;monorepo)
      </>
    ),
  },
  {
    keyword: "t",
    info: "list of git tags",
  },
  {
    keyword: "u",
    info: (
      <>
        package contents preview on <ExternalLink href="https://unpkg.com" />
      </>
    ),
  },
  {
    keyword: "v",
    info: (
      <>
        list of package versions with dates on{" "}
        <ExternalLink href="https://www.npmjs.com" />
      </>
    ),
  },
  {
    keyword: "x",
    info: (
      <>
        package page on <ExternalLink href="https://npmx.dev" />
      </>
    ),
  },
  {
    keyword: "y",
    info: (
      <>
        package page on <ExternalLink href="https://yarnpkg.com" />
      </>
    ),
  },
  {
    keyword: ".",
    info: <>browse GitHub / GitLab code</>,
  },
];

function Keyword({
  keyword,
  onClick,
}: {
  keyword: string;
  onClick: (keyword: string) => void;
}) {
  function handleClick() {
    onClick(keyword);
  }

  return (
    <ClickableCode className="inline-block" onClick={handleClick}>
      {keyword}
    </ClickableCode>
  );
}

export function AvailableDestinations({
  selectedDestination,
  onSelectedDestinationChange,
}: {
  selectedDestination: string | undefined;
  onSelectedDestinationChange: (selectedDestination: string) => void;
}) {
  return (
    <>
      <ul className="overflow-hidden">
        {destinations.map(({ keyword, aliases = [], info }) => (
          <li
            key={keyword}
            className={cn(
              "whitespace-nowrap",
              (keyword === selectedDestination ||
                aliases.some(
                  (alias) => alias.keyword === selectedDestination,
                )) &&
                "text-primary",
            )}
          >
            <Keyword keyword={keyword} onClick={onSelectedDestinationChange} />{" "}
            <span className="mr-10 ml-1 inline-block align-top whitespace-normal">
              {info}
              {aliases.length > 0 && (
                <>
                  {" "}
                  (aliased as{" "}
                  {aliases.map((alias, index) => (
                    <React.Fragment key={alias.keyword}>
                      {index > 0 && " or "}
                      <Keyword
                        keyword={alias.keyword}
                        onClick={onSelectedDestinationChange}
                      />{" "}
                      {alias.remark}
                    </React.Fragment>
                  ))}
                  )
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p>
        Omitting the destination or entering an non-existing one takes you to
        the package page on <ExternalLink href="https://www.npmjs.com" /> as if
        you used&nbsp;
        <Keyword keyword="n" onClick={onSelectedDestinationChange} />.
      </p>
    </>
  );
}
