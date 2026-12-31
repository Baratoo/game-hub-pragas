import type { Metadata } from "next";

import { Preload } from "@/components/preload";
import { ShopPage } from "@/features/shop/shop-page";

export const metadata: Metadata = { title: "Loja | Game Hub Pragas" };

export default function Page() {
  return (
    <>
      <Preload paths={["/local", "/family", "/shop/new", "/shop/deals", "/shop/top"]} />
      <ShopPage />
    </>
  );
}
