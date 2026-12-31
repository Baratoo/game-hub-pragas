import type { Metadata } from "next";
import { Suspense } from "react";

import { PixelBug } from "@/components/pixel-bug";
import { Connect } from "@/features/pairing/connect";

export const metadata: Metadata = { title: "Conectar computador | Game Hub Pragas" };

export default function ConnectPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-6 px-6 py-16">
      <PixelBug className="h-auto w-16 text-primary" />
      <h1 className="text-4xl font-extrabold tracking-tight text-balance">
        Conectar este computador
      </h1>
      <Suspense fallback={<p>Carregando…</p>}>
        <Connect />
      </Suspense>
    </main>
  );
}
