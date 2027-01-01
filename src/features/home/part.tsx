import type { ReactNode } from "react";

/** Divisão dentro de um bloco do Início. */
export const Part = ({
  id,
  title,
  about,
  children,
}: {
  id: string;
  title: string;
  about?: string;
  children: ReactNode;
}) => (
  <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
    <div className="flex flex-col gap-1">
      <h3 id={id} className="text-lg font-semibold">
        {title}
      </h3>
      {about && <p className="max-w-[70ch] text-sm text-pretty text-muted-foreground">{about}</p>}
    </div>
    {children}
  </section>
);
