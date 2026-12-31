import type { Metadata } from "next";
import { Suspense } from "react";

import { Preload } from "@/components/preload";
import { FamilyPage } from "@/features/family/family-page";

export const metadata: Metadata = { title: "Família Steam | Game Hub Pragas" };

export default function Page() {
  return (
    <Suspense>
      <Preload paths={["/family"]} />
      <FamilyPage />
    </Suspense>
  );
}
