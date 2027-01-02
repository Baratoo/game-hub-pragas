"use client";

import { CrashActions } from "@/features/shell/crash";
import { Page } from "@/features/shell/page";

/** Falha em uma página: o menu continua funcionando. */
export default function PageError({ error }: { error: unknown }) {
  return (
    <Page title="Esta página falhou">
      <CrashActions error={error} />
    </Page>
  );
}
