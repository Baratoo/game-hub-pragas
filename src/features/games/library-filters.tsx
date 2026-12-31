"use client";

import { ListFilterIcon, XIcon } from "lucide-react";
import { type ReactNode, useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

import {
  type Game,
  GROUP_KEYS,
  type GroupKey,
  GROUPS,
  INITIAL_VIEW,
  optionsOf,
  type Order,
  ORDERS,
  type View,
} from "./catalog";

const OPTION_CLASS =
  "flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground has-data-checked:text-foreground pointer-coarse:min-h-10";

function Group({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="pb-1.5 font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

/** Busca e filtros. As opções ficam no painel; fora dele aparece só o que está em uso. */
export function LibraryFilters({
  games,
  view,
  found,
  onChange,
}: {
  games: Game[];
  view: View;
  found: number;
  onChange: (part: Partial<View>) => void;
}) {
  // Gênero e origem que nenhum jogo tem só ocupariam espaço. Opção marcada nunca some.
  const present = useMemo(() => {
    const used = (key: GroupKey) =>
      Object.entries(optionsOf(key)).filter(([, { test }]) => games.some(test));
    return {
      genre: used("genre").sort(([, a], [, b]) => a.label.localeCompare(b.label, "pt-BR")),
      origin: used("origin"),
    };
  }, [games]);
  const choicesOf = (key: GroupKey) => {
    const all = Object.entries(optionsOf(key));
    if (key !== "genre" && key !== "origin") return all;
    const shown = present[key];
    const missing = all.filter(
      ([value]) => view[key].includes(value) && !shown.some(([other]) => other === value),
    );
    return [...shown, ...missing];
  };
  const toggle = (key: GroupKey, value: string) =>
    onChange({
      [key]: view[key].includes(value)
        ? view[key].filter((item) => item !== value)
        : [...view[key], value],
    });
  const active = GROUP_KEYS.flatMap((key) =>
    view[key].map((value) => ({ key, value, label: optionsOf(key)[value]!.label })),
  );
  const clear = () => onChange({ ...INITIAL_VIEW, search: view.search, order: view.order });

  const checks = (key: GroupKey, className?: string, list?: string) => {
    const choices = choicesOf(key);
    if (choices.length === 0) return null;
    return (
      <Group title={GROUPS[key].title} className={className}>
        <div className={list ?? "flex flex-col"}>
          {choices.map(([value, { label }]) => (
            <label key={value} className={OPTION_CLASS}>
              <Checkbox
                checked={view[key].includes(value)}
                onCheckedChange={() => toggle(key, value)}
              />
              {label}
            </label>
          ))}
        </div>
      </Group>
    );
  };
  const total = `${found.toLocaleString("pt-BR")} ${found === 1 ? "jogo" : "jogos"}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          type="search"
          name="busca"
          aria-label="Buscar jogo"
          placeholder="Buscar jogo…"
          autoComplete="off"
          spellCheck={false}
          value={view.search}
          onChange={(event) => onChange({ search: event.target.value })}
          className="h-10 sm:w-80"
        />
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="secondary"
                aria-label={active.length > 0 ? `Filtros, ${active.length} em uso` : "Filtros"}
                title="Filtrar e ordenar"
                className={cn("h-10 px-3", active.length > 0 && "border-brand-text")}
              />
            }
          >
            <ListFilterIcon aria-hidden />
            {active.length > 0 && (
              <span className="min-w-5 rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground tabular-nums">
                {active.length}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent className="sm:w-[56rem]">
            <div className="flex min-h-13 items-center justify-between gap-3 border-b px-5">
              <PopoverTitle>Filtros</PopoverTitle>
              <div className="flex items-center gap-3 text-sm">
                <span aria-hidden className="text-muted-foreground tabular-nums max-sm:hidden">
                  {total}
                </span>
                <Button variant="ghost" size="sm" disabled={active.length === 0} onClick={clear}>
                  Limpar tudo
                </Button>
                <PopoverClose render={<Button size="sm" className="sm:hidden" />}>
                  Ver {total}
                </PopoverClose>
              </div>
            </div>
            <div className="grid min-h-0 grid-cols-2 gap-x-5 gap-y-5 overflow-y-auto overscroll-contain p-5 sm:grid-cols-5">
              {checks("genre", "col-span-full", "grid grid-cols-2 gap-x-5 sm:grid-cols-5")}
              <div className="col-span-full border-t" />
              {checks("status", "col-span-2", "grid grid-cols-2 gap-x-5")}
              {checks("hours")}
              {checks("progress")}
              <div className="flex min-w-0 flex-col gap-5">
                {checks("only")}
                {checks("origin")}
              </div>
              <div className="col-span-full border-t" />
              <Group title="Ordenar por" className="col-span-full">
                <RadioGroup
                  aria-label="Ordenar por"
                  value={view.order}
                  onValueChange={(order: Order) => onChange({ order })}
                  className="grid grid-cols-2 gap-x-5 sm:grid-cols-5"
                >
                  {Object.entries(ORDERS).map(([value, label]) => (
                    <label key={value} className={OPTION_CLASS}>
                      <RadioGroupItem value={value as Order} />
                      {label}
                    </label>
                  ))}
                </RadioGroup>
              </Group>
            </div>
          </PopoverContent>
        </Popover>
        <p role="status" className="ml-auto shrink-0 text-sm text-muted-foreground tabular-nums">
          {total}
        </p>
      </div>
      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <ul aria-label="Filtros em uso" className="contents">
            {active.map(({ key, value, label }) => (
              <li key={`${key}-${value}`}>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={`Tirar o filtro ${GROUPS[key].title}: ${label}`}
                  onClick={() => toggle(key, value)}
                  className="pointer-coarse:h-9"
                >
                  {label}
                  <XIcon aria-hidden data-icon="inline-end" />
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" onClick={clear} className="pointer-coarse:h-9">
            Limpar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
