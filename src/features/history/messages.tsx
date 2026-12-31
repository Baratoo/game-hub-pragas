"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { DOWNLOAD } from "@/lib/links";

export function NoSessions() {
  return (
    <Empty className="items-start bg-card p-8 text-left">
      <EmptyHeader className="max-w-xl items-start">
        <EmptyTitle className="text-lg">Nenhuma sessão ainda</EmptyTitle>
        <EmptyDescription className="text-base">
          Instale o coletor no computador onde você joga: ele envia o que a Steam ainda guarda e
          registra as próximas sozinho.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="max-w-none items-start">
        <a className={buttonVariants({ size: "lg" })} href={DOWNLOAD}>
          Baixar o coletor para Windows
        </a>
      </EmptyContent>
    </Empty>
  );
}

export function LoadError({
  title,
  children = "Confira a internet e tente de novo.",
  onRetry,
}: {
  title: string;
  children?: string;
  onRetry: () => void;
}) {
  return (
    <Alert className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <AlertTitle className="text-base">{title}</AlertTitle>
        <AlertDescription>{children}</AlertDescription>
      </div>
      <Button onClick={onRetry}>Tentar de novo</Button>
    </Alert>
  );
}
