"use client";

import { CrashActions } from "@/features/shell/crash";
import { Gate } from "@/features/shell/gate";

import "./globals.css";

/** Último recurso: substitui a página inteira, com o próprio "html". */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="pt-BR" className="dark antialiased">
      <body>
        <title>Game Hub Pragas</title>
        <Gate title="O site falhou">
          <CrashActions error={error} />
        </Gate>
      </body>
    </html>
  );
}
