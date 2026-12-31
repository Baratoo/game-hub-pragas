import type { Metadata } from "next";

import { Devices } from "@/features/account/devices";

export const metadata: Metadata = { title: "Computadores | Game Hub Pragas" };

export default function DevicesPage() {
  return <Devices />;
}
