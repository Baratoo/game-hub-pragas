import type { Metadata } from "next";
import { Suspense } from "react";

import { LibraryPage } from "@/features/games/library-page";

export const metadata: Metadata = { title: "Biblioteca | Game Hub Pragas" };

export default function Page() {
  return (
    <Suspense>
      <LibraryPage />
    </Suspense>
  );
}
