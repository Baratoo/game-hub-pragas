import type { ReactNode } from "react";

import { Badge } from "@/components/logo";

/** Tela sem menu: entrada no site e conexão do coletor. O emblema aparece inteiro, sobre o roxo. */
export function Gate({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-1">
      <div className="flex items-center justify-center bg-brand p-8 lg:order-last lg:p-16">
        <Badge className="h-auto w-44 sm:w-56 lg:w-full lg:max-w-lg" />
      </div>
      <div className="flex flex-col gap-8 px-6 py-10 sm:px-12 lg:justify-center lg:px-16 xl:px-24">
        <div className="flex flex-col gap-3">
          <h1 className="max-w-[11ch] text-5xl leading-none type-title sm:text-6xl xl:text-7xl">
            {title}
          </h1>
          {lead && <p className="text-xl text-muted-foreground">{lead}</p>}
        </div>
        <div className="flex max-w-xl flex-col items-start gap-5">{children}</div>
      </div>
    </main>
  );
}
