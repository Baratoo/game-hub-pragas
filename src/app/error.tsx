"use client";

import { CrashActions } from "@/features/shell/crash";
import { Gate } from "@/features/shell/gate";

/** Falha fora das páginas com menu, ou no próprio menu. */
export default function SiteError({ error }: { error: unknown }) {
  return (
    <Gate title="O site falhou">
      <CrashActions error={error} />
    </Gate>
  );
}
