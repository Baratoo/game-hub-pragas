"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useMemo, useState } from "react";

import { Mascot } from "@/components/logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { AccountContext } from "@/features/account/account";
import { useMe } from "@/features/account/use-me";
import { SessionsProvider } from "@/features/history/sessions";
import { DiscoverProvider } from "@/features/home/discover";
import { FamilyProvider } from "@/features/family/data";
import { LibraryProvider } from "@/features/games/library";
import { VersionFooter, VersionNotices } from "@/features/version/notices";
import { WishesProvider } from "@/features/wishes/data";
import { type Device, loginPath, type Me } from "@/lib/api";

import { Gate } from "./gate";
import { BottomBar, TopBar } from "./top-bar";

const LOGIN_ERRORS: Record<string, string> = {
  not_allowed: "Esta conta da Steam não está na lista de pessoas do Game Hub Pragas.",
  invalid_login: "A Steam não confirmou a entrada. Tente entrar de novo.",
  steam_unavailable: "A Steam não respondeu. Espere alguns minutos e tente de novo.",
};

function LoginError() {
  const code = useSearchParams().get("erro");
  const message = code && LOGIN_ERRORS[code];
  return message ? (
    <Alert>
      <AlertDescription className="text-base text-foreground">{message}</AlertDescription>
    </Alert>
  ) : null;
}

function SignedIn({ initial, children }: { initial: Me; children: ReactNode }) {
  const [me, setMe] = useState(initial);
  const account = useMemo(
    () => ({
      me,
      removeDevice: (id: number) =>
        setMe((current) => ({
          ...current,
          devices: current.devices.filter((device) => device.id !== id),
        })),
      setDevices: (devices: Device[]) => setMe((current) => ({ ...current, devices })),
    }),
    [me],
  );
  return (
    <AccountContext value={account}>
      <SessionsProvider>
        <LibraryProvider>
          <DiscoverProvider>
            <FamilyProvider>
              <WishesProvider>
                <a
                  href="#conteudo"
                  className={buttonVariants({
                    className: "fixed top-3 left-3 z-50 not-focus:sr-only",
                  })}
                >
                  Ir para o conteúdo
                </a>
                <div className="flex min-h-svh flex-col pb-14 md:pb-0">
                  <TopBar me={me} />
                  <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
                    {children}
                  </main>
                  <VersionFooter />
                  <BottomBar />
                </div>
                <VersionNotices />
              </WishesProvider>
            </FamilyProvider>
          </DiscoverProvider>
        </LibraryProvider>
      </SessionsProvider>
    </AccountContext>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const state = useMe();

  if (state === "loading") {
    return (
      <div role="status" className="flex min-h-svh flex-col items-center justify-center gap-4">
        <Mascot className="size-20" />
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }
  if (typeof state === "object") return <SignedIn initial={state}>{children}</SignedIn>;
  return (
    <Gate title="Game Hub Pragas" lead="Minha vida gamer">
      {state === "error" ? (
        <>
          <p role="alert">Não foi possível falar com o servidor. Confira a internet.</p>
          <Button size="lg" onClick={() => location.reload()}>
            Tentar de novo
          </Button>
        </>
      ) : (
        <>
          <Suspense>
            <LoginError />
          </Suspense>
          <a className={buttonVariants({ size: "lg" })} href={loginPath()}>
            Entrar com a Steam
          </a>
        </>
      )}
    </Gate>
  );
}
