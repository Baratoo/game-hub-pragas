import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";

/** Botão que leva do Início para a aba de onde veio o bloco. */
export const GoTo = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} prefetch={false} className={buttonVariants({ variant: "secondary" })}>
    {children}
  </Link>
);
