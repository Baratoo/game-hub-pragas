import type { Metadata } from "next";

import { Settings } from "@/features/settings/settings";

export const metadata: Metadata = { title: "Configurações | Game Hub Pragas" };

export default function SettingsPage() {
  return <Settings />;
}
