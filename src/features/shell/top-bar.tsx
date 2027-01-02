"use client";

import {
  HeartIcon,
  HistoryIcon,
  HouseIcon,
  LibraryBigIcon,
  LogOutIcon,
  MenuIcon,
  MonitorIcon,
  SettingsIcon,
  StoreIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Mascot } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useNewAlerts } from "@/features/wishes/data";
import { api, type Me } from "@/lib/api";
import { cn } from "@/lib/utils";

const MAIN = [
  { href: "/", label: "Início", icon: HouseIcon },
  { href: "/historico", label: "Histórico", icon: HistoryIcon },
  { href: "/biblioteca", label: "Biblioteca", icon: LibraryBigIcon },
  { href: "/familia", label: "Família", icon: UsersIcon },
  { href: "/loja", label: "Loja", icon: StoreIcon },
  { href: "/desejos", label: "Desejos", icon: HeartIcon },
];
const DEVICES = { href: "/computadores", label: "Computadores", icon: MonitorIcon };
const SETTINGS = { href: "/configuracoes", label: "Configurações", icon: SettingsIcon };

type Item = (typeof MAIN)[number];

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring";

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || (href === "/biblioteca" && pathname === "/jogo");
}

async function leave() {
  await api("/auth/logout", { method: "POST" }).catch(() => {});
  location.reload();
}

/** Avisos de preço que a pessoa ainda não viu, ao lado de "Desejos". */
function AlertCount({ item }: { item: Item }) {
  const total = useNewAlerts();
  if (item.href !== "/desejos" || total === 0) return null;
  return (
    <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-primary-foreground tabular-nums">
      {total}
      <span className="sr-only">{total === 1 ? " aviso novo" : " avisos novos"}</span>
    </span>
  );
}

/** Item da barra. O traço roxo marca a página atual. */
function BarItem({ item, compact = false }: { item: Item; compact?: boolean }) {
  const active = useActive()(item.href);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        prefetch={false}
        title={compact ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-16 items-center gap-2 px-3 font-medium text-muted-foreground transition-colors hover:text-foreground lg:px-4",
          "after:absolute after:inset-x-3 after:bottom-0 after:h-1 after:rounded-t-full lg:after:inset-x-4",
          active && "text-foreground after:bg-brand-text",
          FOCUS,
        )}
      >
        {compact && <Icon aria-hidden className="size-5" />}
        <span className={cn(compact && "sr-only xl:not-sr-only")}>{item.label}</span>
        <AlertCount item={item} />
      </Link>
    </li>
  );
}

/** No celular, as seis páginas ficam à mão, embaixo. O resto continua no menu de cima. */
export function BottomBar() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Principal"
      // Abaixo dos menus e dos filtros (z-30), que também abrem junto ao pé da tela.
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-sidebar md:hidden"
    >
      <ul className="grid h-14 grid-cols-6">
        {MAIN.map((item) => {
          const { href, label, icon: Icon } = item;
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted-foreground",
                  "after:absolute after:inset-x-2 after:top-0 after:h-1 after:rounded-b-full",
                  active && "text-foreground after:bg-brand-text",
                  FOCUS,
                )}
              >
                <Icon aria-hidden className="size-5" />
                {label}
                <span className="absolute top-1 left-1/2 ml-1">
                  <AlertCount item={item} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** O que não cabe na barra de baixo. */
function MobileMenu({ items, name }: { items: Item[]; name: string | null }) {
  const [open, setOpen] = useState(false);
  const isActive = useActive();
  const row = cn("flex h-12 w-full items-center gap-3 rounded-lg px-3 text-base", FOCUS);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-lg" aria-label="Abrir o menu" />}
        className="ml-auto md:hidden"
      >
        <MenuIcon aria-hidden />
      </SheetTrigger>
      <SheetContent side="top" showCloseButton={false} className="gap-2 bg-sidebar p-4 pt-3">
        <div className="flex items-center justify-between pl-3">
          <SheetTitle className="text-lg type-title">Menu</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon-lg" aria-label="Fechar o menu" />}>
            <XIcon aria-hidden />
          </SheetClose>
        </div>
        <nav aria-label="Mais">
          <ul className="flex flex-col gap-1">
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      row,
                      active ? "bg-primary text-primary-foreground" : "active:bg-secondary",
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          onClick={leave}
          className={cn(row, "text-muted-foreground active:bg-secondary")}
        >
          <LogOutIcon aria-hidden className="size-5" />
          Sair{name && ` de ${name}`}
        </button>
      </SheetContent>
    </Sheet>
  );
}

/** Menu horizontal, no topo. No celular, as páginas principais ficam na barra de baixo. */
export function TopBar({ me }: { me: Me }) {
  const more = me.admin ? [DEVICES, SETTINGS] : [DEVICES];
  const exit = `Sair${me.name ? ` de ${me.name}` : ""}`;
  return (
    <header className="sticky top-0 z-40 border-b bg-sidebar">
      <div className="mx-auto flex h-16 max-w-page items-center gap-4 px-4 sm:px-8 lg:gap-8 lg:px-10">
        <Link
          href="/"
          prefetch={false}
          aria-label="Game Hub Pragas, ir para o início"
          translate="no"
          className={cn("flex items-center gap-3 rounded-sm", FOCUS)}
        >
          <Mascot className="size-11 shrink-0" />
          <span className="text-lg type-title whitespace-nowrap md:max-lg:hidden">
            Game Hub Pragas
          </span>
        </Link>
        <nav aria-label="Principal" className="hidden flex-1 md:block">
          <ul className="flex items-center">
            {MAIN.map((item) => (
              <BarItem key={item.href} item={item} />
            ))}
            <li aria-hidden className="flex-1" />
            {more.map((item) => (
              <BarItem key={item.href} item={item} compact />
            ))}
          </ul>
        </nav>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={exit}
          title={exit}
          onClick={leave}
          className="-ml-4 hidden text-muted-foreground md:inline-flex lg:-ml-8"
        >
          <LogOutIcon aria-hidden className="size-5" />
        </Button>
        <MobileMenu items={more} name={me.name} />
      </div>
    </header>
  );
}
