"use client";

import { useEffect, useState } from "react";

import { SITE_VERSION } from "@/lib/version";

const RELEASES = "https://api.github.com/repos/Baratoo/game-hub-pragas/releases/latest";
const EVERY = 10 * 60 * 1000;
/** Voltar para a aba também confere, mas não a cada troca de janela. */
const AT_LEAST = 60 * 1000;
const MEMORY = "versao-coletor";
const FRESH = 5 * 60 * 1000;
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

/** Última versão do coletor que o GitHub informou, para todas as abas. */
function remembered() {
  try {
    const [version = "", at] = (localStorage.getItem(MEMORY) ?? "").split("@");
    const age = Date.now() - Number(at);
    return VERSION.test(version) ? { version, fresh: age >= 0 && age < FRESH } : null;
  } catch {
    return null;
  }
}

/** O GitHub aceita 60 perguntas por hora de cada internet, e o coletor usa a mesma cota. */
async function readCollector() {
  const known = remembered();
  if (known?.fresh) return known.version;
  const version = await read(RELEASES, "tag_name");
  if (version === null) return known?.version ?? null;
  try {
    localStorage.setItem(MEMORY, `${version}@${Date.now()}`);
  } catch {
    // Sem armazenamento, pergunta de novo na próxima página.
  }
  return version;
}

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
        readCollector(),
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
