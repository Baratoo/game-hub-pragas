import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Gate } from "@/features/shell/gate";

export const metadata: Metadata = { title: "Página não encontrada | Game Hub Pragas" };

export default function NotFound() {
  return (
    <Gate title="Página não encontrada" lead="Este endereço não existe no Game Hub Pragas.">
      <Link href="/" prefetch={false} className={buttonVariants({ size: "lg" })}>
        Ir para o Início
      </Link>
    </Gate>
  );
}
