"use client";

import { createContext, use } from "react";

import type { Device, Me } from "@/lib/api";

type Account = {
  me: Me;
  removeDevice: (id: number) => void;
  setDevices: (devices: Device[]) => void;
};

export const AccountContext = createContext<Account | null>(null);

/** Dados de quem entrou. Só existe dentro do AppShell. */
export function useAccount(): Account {
  const account = use(AccountContext);
  if (!account) throw new Error("useAccount fora do AppShell");
  return account;
}
