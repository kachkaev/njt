import { H2 } from "./page/h2";
import { QueryPlayground } from "./page/query-playground";
import { ExternalLink } from "./shared/external-link";

export default function Page() {
  return (
    <>
      <QueryPlayground />

      <H2>More!</H2>
      <p>
        <code>njt</code> gives you an even bigger productivity boost when
        integrated into browser or&nbsp;terminal. See instructions in{" "}
        <ExternalLink href="https://github.com/kachkaev/njt/blob/main/README.md#getting-njt">
          GitHub&nbsp;repo’s&nbsp;README
        </ExternalLink>
        .
      </p>
      <p>
        Crafted by{" "}
        <ExternalLink href="https://en.kachkaev.ru">
          Alexander Kachkaev
        </ExternalLink>{" "}
        using <ExternalLink href="https://nextjs.org">Next.js</ExternalLink>,
        hosted&nbsp;by&nbsp;
        <ExternalLink href="https://vercel.com">Vercel</ExternalLink>
        &nbsp;💚
      </p>
    </>
  );
}
