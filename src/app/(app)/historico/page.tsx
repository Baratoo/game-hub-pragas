import type { Metadata } from "next";

import { History } from "@/features/history/history";

export const metadata: Metadata = { title: "Histórico | Game Hub Pragas" };

export default function HistoryPage() {
  return <History />;
}
