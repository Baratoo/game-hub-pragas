import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Moldura de toda página com menu: um título, uma ação opcional e o conteúdo. */
export function Page({
  title,
  about,
  hideTitle = false,
  children,
}: {
  title: ReactNode;
  about?: string;
  /** Só para leitor de tela, quando o conteúdo já abre a página. */
  hideTitle?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[104rem] flex-col gap-8 px-4 py-6 sm:px-8 lg:gap-10 lg:px-10 lg:py-9">
      <header className={cn("flex flex-col gap-2", hideTitle && "sr-only")}>
        {typeof title === "string" ? (
          <h1 className="text-3xl type-title lg:text-4xl">{title}</h1>
        ) : (
          title
        )}
        {about && <p className="max-w-prose text-muted-foreground">{about}</p>}
      </header>
      {children}
    </div>
  );
}

/** Bloco da página. Sem caixa: o título e o espaço já separam. */
export function Section({
  id,
  title,
  about,
  action,
  className,
  children,
}: {
  id: string;
  title: string;
  about?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col gap-5", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-xl type-title">
            {title}
          </h2>
          {about && (
            <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">{about}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
