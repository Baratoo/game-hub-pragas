import type { Metadata } from "next";
import { Suspense } from "react";

import { Preload } from "@/components/preload";
import { LibraryPage } from "@/features/games/library-page";

export const metadata: Metadata = { title: "Biblioteca | Game Hub Pragas" };

export default function Page() {
  return (
    <Suspense>
      <Preload paths={["/local", "/family"]} />
      <LibraryPage />
    </Suspense>
  );
}
