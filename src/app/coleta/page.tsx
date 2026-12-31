import type { Metadata } from "next";

import { LocalData } from "@/features/local/local-data";

export const metadata: Metadata = { title: "Dados do computador | Game Hub Pragas" };

export default function LocalDataPage() {
  return <LocalData />;
}
