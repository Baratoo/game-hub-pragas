"use client";

import { useEffect, useState } from "react";

import { SITE_VERSION } from "@/lib/version";

const RELEASES = "https://api.github.com/repos/Baratoo/game-hub-pragas/releases/latest";
const EVERY = 10 * 60 * 1000;
/** Voltar para a aba também confere, mas não a cada troca de janela. */
const AT_LEAST = 60 * 1000;
const VERSION = /^\d{1,6}\.\d{1,6}\.\d{1,6}$/;

const read = async (url: string, field: string, init?: RequestInit) => {
  try {
    const response = await fetch(url, init);
    const body = response.ok ? ((await response.json()) as Record<string, unknown>) : {};
    const version = String(body[field]).replace(/^v/, "");
    return VERSION.test(version) ? version : null;
  } catch {
    return null; // Sem resposta, sem aviso: o site funciona igual.
  }
};

/** Versões publicadas agora: ao abrir a página, a cada dez minutos e ao voltar para a aba. */
export function useUpdates() {
  const [latest, setLatest] = useState({ site: SITE_VERSION, collector: null as string | null });
  useEffect(() => {
    let active = true;
    let last = 0;
    async function check() {
      last = Date.now();
      const [site, collector] = await Promise.all([
        read("/version.json", "site", { cache: "no-store" }),
        read(RELEASES, "tag_name"),
      ]);
      if (!active) return;
      setLatest((known) => ({
        site: site ?? known.site,
        collector: collector ?? known.collector,
      }));
    }
    const wake = () => {
      if (document.visibilityState === "visible" && Date.now() - last > AT_LEAST) void check();
    };
    void check();
    const timer = setInterval(wake, EVERY);
    document.addEventListener("visibilitychange", wake);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return latest;
}
