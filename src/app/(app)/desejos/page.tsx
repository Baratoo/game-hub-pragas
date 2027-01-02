import type { Metadata } from "next";
import { Suspense } from "react";

import { Preload } from "@/components/preload";
import { WishesPage } from "@/features/wishes/wishes-page";

export const metadata: Metadata = { title: "Lista de desejos | Game Hub Pragas" };

export default function Page() {
  return (
    <Suspense>
      <Preload paths={["/wishlist"]} />
      <WishesPage />
    </Suspense>
  );
}
