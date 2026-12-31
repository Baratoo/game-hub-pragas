"use client";

import {
  Gamepad2Icon,
  HistoryIcon,
  HouseIcon,
  LogOutIcon,
  MonitorIcon,
  PanelLeftIcon,
  SettingsIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useMemo, useState } from "react";

import { Mascot } from "@/components/logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AccountContext } from "@/features/account/account";
import { useMe } from "@/features/account/use-me";
import { SessionsProvider } from "@/features/history/sessions";
import { DiscoverProvider } from "@/features/home/discover";
import { LibraryProvider } from "@/features/games/library";
import { api, loginPath, type Me } from "@/lib/api";

import { Gate } from "./gate";

const MAIN = [
  { href: "/", label: "Visão geral", icon: HouseIcon },
  { href: "/historico", label: "Histórico", icon: HistoryIcon },
  { href: "/jogos", label: "Jogos", icon: Gamepad2Icon },
];
const DEVICES = { href: "/computadores", label: "Computadores", icon: MonitorIcon };
const SETTINGS = { href: "/configuracoes", label: "Configurações", icon: SettingsIcon };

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

function NavItems({ items }: { items: typeof MAIN }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu className="gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href === "/jogos" && pathname === "/jogo");
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              isActive={active}
              tooltip={label}
              className="h-10 gap-3 px-3 data-active:bg-primary data-active:text-primary-foreground data-active:hover:bg-primary"
              render={
                <Link
                  href={href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                />
              }
            >
              <Icon aria-hidden />
              <span>{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function AppSidebar({ me }: { me: Me }) {
  const { toggleSidebar, isMobile } = useSidebar();
  async function leave() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    location.reload();
  }
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-3">
          <Mascot className="size-14 shrink-0 group-data-[collapsible=icon]:size-8" />
          <p
            translate="no"
            className="text-lg leading-tight type-title text-foreground group-data-[collapsible=icon]:hidden"
          >
            Game Hub
            <br />
            Pragas
          </p>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Principal">
          <SidebarGroup>
            <SidebarGroupContent>
              <NavItems items={MAIN} />
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarSeparator className="mx-4 data-horizontal:w-auto" />
          <SidebarGroup>
            <SidebarGroupContent>
              <NavItems items={me.admin ? [DEVICES, SETTINGS] : [DEVICES]} />
            </SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className="gap-1">
          {!isMobile && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className="h-10 gap-3 px-3"
                tooltip="Abrir o menu"
                onClick={toggleSidebar}
              >
                <PanelLeftIcon aria-hidden />
                <span>Recolher menu</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton className="h-10 gap-3 px-3" tooltip="Sair" onClick={leave}>
              <LogOutIcon aria-hidden />
              <span>Sair{me.name && ` de ${me.name}`}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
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
    }),
    [me],
  );
  return (
    <AccountContext value={account}>
      <SessionsProvider>
        <LibraryProvider>
          <DiscoverProvider>
            <TooltipProvider>
              <SidebarProvider style={{ "--sidebar-width": "15rem" } as React.CSSProperties}>
                <a
                  href="#conteudo"
                  className={buttonVariants({
                    className: "fixed top-3 left-3 z-50 not-focus:sr-only",
                  })}
                >
                  Ir para o conteúdo
                </a>
                <AppSidebar me={me} />
                <SidebarInset id="conteudo" tabIndex={-1} className="min-w-0 outline-none">
                  <div className="flex h-14 items-center gap-3 border-b bg-sidebar px-4 md:hidden">
                    <SidebarTrigger />
                    <Mascot className="size-9" />
                    <p translate="no" className="type-title">
                      Game Hub Pragas
                    </p>
                  </div>
                  {children}
                </SidebarInset>
              </SidebarProvider>
            </TooltipProvider>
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
