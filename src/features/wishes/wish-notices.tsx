"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { gameTitle } from "@/components/game-link";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/features/version/notice";
import { storeUrl } from "@/lib/links";

import { useWishes } from "./data";
import { alertEnd, alertText } from "./wishes";

/** Com o site aberto, confere os avisos ao voltar para a aba, no máximo a cada meia hora. */
const AT_LEAST = 30 * 60 * 1000;

/** Avisos da lista de desejos, no mesmo canto dos avisos de versão. */
export function WishNotices() {
  const { data, refresh, problem, closeProblem, seeAlerts } = useWishes();
  const inList = usePathname() === "/desejos";
  const last = useRef(0);
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    last.current = Date.now();
    const wake = () => {
      if (document.visibilityState !== "visible" || Date.now() - last.current < AT_LEAST) return;
      last.current = Date.now();
      void refresh();
    };
    document.addEventListener("visibilitychange", wake);
    return () => document.removeEventListener("visibilitychange", wake);
  }, [refresh]);

  const fresh = data?.alerts.filter(({ seen }) => !seen) ?? [];
  const [first] = fresh;
  return (
    <>
      {problem && (
        <Notice title="A lista de desejos não mudou" onClose={closeProblem}>
          {problem}
        </Notice>
      )}
      {first && !inList && (
        <Notice
          title={
            fresh.length === 1
              ? `${gameTitle(first)} entrou em promoção`
              : `${fresh.length} jogos da sua lista entraram em promoção`
          }
          onClose={() => void seeAlerts(fresh)}
          action={
            <div className="flex flex-wrap gap-2">
              <a
                href={storeUrl(first.appId)}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ size: "sm" })}
              >
                {fresh.length === 1 ? "Ver na Steam" : `Ver ${gameTitle(first)}`}
                <span className="sr-only">, abre em outra aba</span>
              </a>
              <Link
                href="/desejos"
                prefetch={false}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Ver a lista
              </Link>
            </div>
          }
        >
          {fresh.length > 1 && `${gameTitle(first)}: `}
          {alertText(first)}. {alertEnd(first, now) && `${alertEnd(first, now)}.`}
        </Notice>
      )}
    </>
  );
}
