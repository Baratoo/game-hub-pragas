"use client";

import { useEffect, useState } from "react";

import { loadMe, type Me } from "@/lib/api";

/** "loading" até a API responder; "out" para quem ainda não entrou. */
export function useMe(): "loading" | "error" | "out" | Me {
  const [state, setState] = useState<"loading" | "error" | "out" | Me>("loading");
  useEffect(() => {
    let active = true;
    loadMe().then(
      (me) => active && setState(me ?? "out"),
      () => active && setState("error"),
    );
    return () => {
      active = false;
    };
  }, []);
  return state;
}
