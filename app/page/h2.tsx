import type * as React from "react";

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-12 text-[1em] font-bold">{children}</h2>;
}
