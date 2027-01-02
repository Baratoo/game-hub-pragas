"use client";

import { ArrowDownUpIcon, CheckIcon, DownloadIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { GameLink, gameTitle } from "@/components/game-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { GameMenu } from "@/features/games/game-menu";
import { formatDate } from "@/features/history/format";
import { LoadError, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { PriceTag } from "@/features/shop/price";
import { api } from "@/lib/api";
import { storeUrl } from "@/lib/links";
import { useSteps } from "@/lib/use-steps";
import { cn } from "@/lib/utils";

import { useWishes, type Wish, type WishAlert, type WishesResponse } from "./data";
import {
  alertEnd,
  alertText,
  checkedText,
  type Filter,
  FILTERS,
  isNewDeal,
  lowestText,
  offerOf,
  offerText,
  type Order,
  ORDERS,
  readView,
  selectWishes,
  titleOf,
  type View,
  writeView,
} from "./wishes";

const GRID =
  "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-6 4xl:grid-cols-8";
const OPTION =
  "flex min-h-8 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground has-data-checked:text-foreground pointer-coarse:min-h-10";
const ALERTS = 6;

function Card({
  wish,
  now,
  selecting,
  selected,
  onSelect,
}: {
  wish: Wish;
  now: number;
  selecting: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const title = titleOf(wish);
  const game = {
    appId: wish.appId,
    name: title,
    imageUrl: wish.game?.imageUrl ?? wish.imageUrl,
  };
  const offer = offerOf(wish, now);
  const lowest = lowestText(wish, now);
  const checked = checkedText(wish, now);
  return (
    <GameMenu
      game={game}
      button={selecting ? null : undefined}
      className={cn(
        "group/game relative flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card transition-[border-color] duration-150",
        selected && "border-brand-text",
      )}
    >
      <div className="relative">
        <GameCover
          src={game.imageUrl}
          className={cn("w-full rounded-none outline-none", offer === "owned" && "opacity-60")}
        />
        {isNewDeal(wish, now) && (
          <p className="absolute bottom-2 left-2 rounded-sm bg-shop-vivid px-2 py-0.5 text-xs font-bold text-white">
            Nova promoção
          </p>
        )}
      </div>
      {selecting && (
        <label className="absolute top-2 left-2 z-10 flex size-10 cursor-pointer items-center justify-center rounded-md bg-background/80">
          <Checkbox
            checked={selected}
            onCheckedChange={onSelect}
            aria-label={`Selecionar ${title}`}
          />
        </label>
      )}
      <div className="flex grow flex-col gap-3 p-4 text-sm">
        <div className="flex flex-col gap-1">
          <h3 className="truncate text-base font-semibold" title={title}>
            <GameLink game={game} />
          </h3>
          {offer !== "owned" && wish.game && <PriceTag game={wish.game} now={now} />}
          <p className={cn("text-muted-foreground", offer === "owned" && "text-foreground")}>
            {offerText(wish, now)}
          </p>
        </div>
        {offer !== "owned" && (
          <div className="flex flex-col gap-1 text-muted-foreground empty:hidden">
            {lowest && <p className="text-brand-text">{lowest}</p>}
            {wish.shared && <p>Sua família tem uma cópia para emprestar</p>}
          </div>
        )}
        <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 pt-1">
          <a
            href={storeUrl(wish.appId)}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: offer === "owned" ? "secondary" : "default" })}
          >
            Ver na Steam
            <span className="sr-only">: {title}, abre em outra aba</span>
          </a>
          {offer === "owned" && !selecting && <RemoveOwned wish={wish} />}
        </div>
        <p className="text-xs text-muted-foreground">
          Na lista desde {formatDate(wish.addedAt)}
          {checked && offer !== "owned" && (
            <span className="block">Loja: Steam. Preço verificado {checked}</span>
          )}
        </p>
      </div>
    </GameMenu>
  );
}

function RemoveOwned({ wish }: { wish: Wish }) {
  const { remove } = useWishes();
  return (
    <Button
      variant="ghost"
      aria-label={`Tirar ${titleOf(wish)} da lista`}
      onClick={() => void remove([wish])}
    >
      Tirar da lista
    </Button>
  );
}

/** Os avisos não lidos ficam até a pessoa os marcar; os antigos continuam um clique adiante. */
function Alerts({ alerts, now }: { alerts: WishAlert[]; now: number }) {
  const { seeAlerts } = useWishes();
  const [all, setAll] = useState(false);
  const fresh = alerts.filter(({ seen }) => !seen);
  const shown = all ? alerts : fresh.slice(0, ALERTS);
  const hidden = alerts.length - shown.length;
  if (alerts.length === 0) return null;
  if (shown.length === 0) {
    return (
      <Button variant="ghost" className="-ml-3.5 self-start" onClick={() => setAll(true)}>
        Ver avisos anteriores
      </Button>
    );
  }
  return (
    <Section
      id="avisos"
      title="Entraram em promoção"
      action={
        fresh.length > 0 && (
          <Button variant="secondary" onClick={() => void seeAlerts(fresh)}>
            Marcar todos como lidos
          </Button>
        )
      }
    >
      <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((alert) => (
          <GameMenu
            key={`${alert.appId}-${alert.at}`}
            game={alert}
            button={null}
            className="group/game relative flex items-center gap-3"
          >
            <GameCover src={alert.imageUrl} small className="w-28" />
            <div className="min-w-0 flex-1 text-sm">
              <h3 className="flex items-center gap-2 font-semibold">
                <span className="truncate">
                  <GameLink game={alert} />
                </span>
                {!alert.seen && (
                  <span className="size-2 shrink-0 rounded-full bg-brand-text">
                    <span className="sr-only">Novo</span>
                  </span>
                )}
              </h3>
              <p>{alertText(alert)}</p>
              <p className="text-muted-foreground">
                {alertEnd(alert, now) ?? `Aviso de ${formatDate(alert.at)}`}
              </p>
            </div>
            {!alert.seen && (
              <Button
                variant="ghost"
                size="icon-lg"
                className="relative z-10"
                title="Marcar como lido"
                aria-label={`Marcar como lido: ${gameTitle(alert)}`}
                onClick={() => void seeAlerts([alert])}
              >
                <CheckIcon aria-hidden />
              </Button>
            )}
          </GameMenu>
        ))}
      </ul>
      {hidden > 0 && (
        <Button variant="secondary" className="self-start" onClick={() => setAll(true)}>
          {hidden === 1 ? "Mostrar mais 1 aviso" : `Mostrar mais ${hidden} avisos`}
        </Button>
      )}
    </Section>
  );
}

/** Copia a lista pública da Steam. Só lê: nada muda na conta de lá. */
function CopyFromSteam({ onCopy }: { onCopy: () => void }) {
  const { refresh } = useWishes();
  const [state, setState] = useState<"idle" | "busy" | string>("idle");
  async function copy() {
    setState("busy");
    try {
      const { found, added } = await api<{ found: number; added: number }>("/wishlist/import", {
        method: "POST",
      });
      if (added > 0) {
        await refresh();
        onCopy();
      }
      setState(
        found === 0
          ? "A Steam não mostrou nenhum jogo: a lista de lá está vazia ou fechada. Para abrir, no perfil da Steam, vá em Editar perfil, Configurações de privacidade, e deixe Detalhes do jogo como Público."
          : added === 0
            ? "Nada novo na lista da Steam."
            : added === 1
              ? "1 jogo copiado da Steam."
              : `${added} jogos copiados da Steam.`,
      );
    } catch {
      setState("A Steam não respondeu. Espere alguns minutos e tente de novo.");
    }
  }
  return (
    <>
      <Button
        variant="secondary"
        className="h-10"
        disabled={state === "busy"}
        onClick={() => void copy()}
      >
        {state === "busy" ? <Spinner aria-hidden /> : <DownloadIcon aria-hidden />}
        Copiar da Steam
      </Button>
      <p role="status" className="order-last basis-full text-sm text-pretty empty:hidden">
        {state !== "idle" && state !== "busy" && state}
      </p>
    </>
  );
}

const Choice = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0">
    <legend className="pb-1.5 font-semibold">{title}</legend>
    {children}
  </fieldset>
);

function Preferences({ settings }: { settings: WishesResponse["settings"] }) {
  const { saveSettings } = useWishes();
  const save = (part: Partial<typeof settings>) => void saveSettings(settings, part);
  return (
    <Section
      id="preferencias"
      title="Como a lista funciona"
      about="O site confere os preços na Steam a cada poucas horas e avisa sozinho quando um jogo da lista entra em promoção: no canto da tela e ao lado de Desejos, no menu. Não precisa configurar nada."
    >
      <div className="grid gap-8 rounded-lg bg-card p-6 md:grid-cols-2">
        <Choice title="Quando eu comprar um jogo">
          <RadioGroup
            aria-label="Quando eu comprar um jogo"
            value={settings.keepOwned}
            onValueChange={(keepOwned: boolean) => save({ keepOwned })}
          >
            <label className={OPTION}>
              <RadioGroupItem value={true} />
              Manter na lista, como comprado
            </label>
            <label className={OPTION}>
              <RadioGroupItem value={false} />
              Tirar da lista sozinho
            </label>
          </RadioGroup>
        </Choice>
        <Choice title="Família">
          <label className={OPTION}>
            <Checkbox
              checked={settings.shareFamily}
              onCheckedChange={(shareFamily) => save({ shareFamily })}
            />
            Mostrar minha lista à família
          </label>
          <p className="text-sm text-pretty text-muted-foreground">
            Ajuda a planejar as compras na aba{" "}
            <Link href="/familia" prefetch={false} className="underline underline-offset-4">
              Família
            </Link>
            . Desligado, só você vê.
          </p>
        </Choice>
      </div>
    </Section>
  );
}

function List({ items, now }: { items: Wish[]; now: number }) {
  const { remove } = useWishes();
  const params = useSearchParams();
  const [view, setView] = useState<View>(() => readView(new URLSearchParams(params)));
  /** null fora do modo de seleção. */
  const [picked, setPicked] = useState<number[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const shown = useMemo(() => selectWishes(items, view, now), [items, view, now]);
  // Um jogo que saiu de vista não pode ser tirado sem a pessoa ver.
  const chosen = shown.filter(({ appId }) => picked?.includes(appId));

  /** Guarda a escolha no endereço: voltar da página de um jogo mostra a mesma lista. */
  function change(part: Partial<View>) {
    const next = { ...view, ...part };
    setView(next);
    setConfirming(false);
    const query = writeView(next);
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }
  const stop = () => {
    setPicked(null);
    setConfirming(false);
  };
  const toggle = (appId: number) => {
    setConfirming(false);
    setPicked((ids) =>
      ids?.includes(appId) ? ids.filter((id) => id !== appId) : [...(ids ?? []), appId],
    );
  };
  const total = (count: number) => `${count} ${count === 1 ? "jogo" : "jogos"}`;

  return (
    <section aria-labelledby="jogos" className="flex flex-col gap-5">
      <h2 id="jogos" className="sr-only">
        Jogos na lista
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
          {(Object.keys(FILTERS) as Filter[]).map((key) => {
            const count = items.filter((wish) => FILTERS[key].test(wish, now)).length;
            const active = view.filter === key;
            return (
              <Button
                key={key}
                variant={active ? "default" : "secondary"}
                aria-pressed={active}
                onClick={() => change({ filter: key })}
                className="h-10"
              >
                {FILTERS[key].label}
                <span className="tabular-nums opacity-80">{count}</span>
              </Button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <Popover>
            <PopoverTrigger render={<Button variant="secondary" className="h-10" />}>
              <ArrowDownUpIcon aria-hidden />
              <span className="sr-only">Ordenar: </span>
              {ORDERS[view.order]}
            </PopoverTrigger>
            <PopoverContent align="end" className="p-5 sm:w-72">
              <div className="flex items-center justify-between pb-2">
                <PopoverTitle>Ordenar por</PopoverTitle>
                <PopoverClose render={<Button size="sm" className="sm:hidden" />}>
                  Pronto
                </PopoverClose>
              </div>
              <RadioGroup
                aria-label="Ordenar por"
                value={view.order}
                onValueChange={(order: Order) => change({ order })}
              >
                {Object.entries(ORDERS).map(([value, label]) => (
                  <label key={value} className={OPTION}>
                    <RadioGroupItem value={value as Order} />
                    {label}
                  </label>
                ))}
              </RadioGroup>
            </PopoverContent>
          </Popover>
          {picked === null && (
            <Button variant="secondary" className="h-10" onClick={() => setPicked([])}>
              Selecionar vários
            </Button>
          )}
        </div>
      </div>

      {picked !== null && (
        <div
          role="group"
          aria-label="Jogos selecionados"
          // Fica à vista enquanto a pessoa percorre a lista.
          className="sticky top-18 z-20 flex flex-wrap items-center gap-2 rounded-lg border bg-popover p-3"
        >
          <p role="status" className="mr-auto px-1 font-semibold tabular-nums">
            {confirming
              ? `Tirar ${total(chosen.length)} da lista?`
              : `${total(chosen.length)} em seleção`}
          </p>
          {confirming ? (
            <>
              <Button
                variant="destructive"
                onClick={() => {
                  void remove(chosen);
                  stop();
                }}
              >
                Tirar da lista
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Voltar
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() =>
                  setPicked(chosen.length === shown.length ? [] : shown.map(({ appId }) => appId))
                }
              >
                {chosen.length === shown.length && shown.length > 0
                  ? "Limpar seleção"
                  : "Selecionar todos"}
              </Button>
              <Button disabled={chosen.length === 0} onClick={() => setConfirming(true)}>
                Tirar selecionados
              </Button>
              <Button variant="ghost" onClick={stop}>
                Cancelar
              </Button>
            </>
          )}
        </div>
      )}

      {shown.length > 0 ? (
        <ul aria-label="Lista de desejos" className={GRID}>
          {shown.map((wish) => (
            <Card
              key={wish.appId}
              wish={wish}
              now={now}
              selecting={picked !== null}
              selected={chosen.includes(wish)}
              onSelect={() => toggle(wish.appId)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Nenhum jogo da sua lista está nesta situação agora.</p>
      )}
    </section>
  );
}

/** Lê os preços atrasados, um pouco por pedido. */
function Reading({ pending }: { pending: number }) {
  const { refresh } = useWishes();
  const state = useSteps("/wishlist/refresh", pending, refresh);
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground empty:hidden">
      {state === "running" && (
        <>
          <Spinner aria-hidden />
          Lendo os preços na Steam…
        </>
      )}
      {state === "failed" &&
        "A Steam não respondeu a tudo. Os preços mostrados são os últimos lidos; abra a página de novo em alguns minutos."}
    </p>
  );
}

function Loaded({ data }: { data: WishesResponse }) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const [copies, setCopies] = useState(0);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/loja"
          prefetch={false}
          className={buttonVariants({ variant: "secondary", className: "h-10" })}
        >
          Procurar na Loja
        </Link>
        <CopyFromSteam onCopy={() => setCopies((count) => count + 1)} />
        {/* Jogos recém-copiados pedem outra leitura. */}
        <Reading key={copies} pending={data.pending} />
      </div>
      <Alerts alerts={data.alerts} now={now} />
      {data.items.length > 0 ? (
        <List items={data.items} now={now} />
      ) : (
        <p className="max-w-[70ch] text-pretty text-muted-foreground">
          Sua lista está vazia. Clique com o botão direito em um jogo da Loja e escolha “Adicionar à
          lista de desejos”. No celular, use o botão de três pontos. Você também pode copiar a lista
          que já tem na Steam.
        </p>
      )}
      <Preferences settings={data.settings} />
    </>
  );
}

/** Os jogos que a pessoa quer comprar, com preço, promoção e avisos. */
export function WishesPage() {
  const { data, status, retry } = useWishes();
  return (
    <Page
      title="Lista de desejos"
      about="Os jogos que você quer comprar. O site acompanha os preços na Steam e avisa quando entrarem em promoção."
    >
      {status === "out" ? (
        <SignedOut />
      ) : status === "error" ? (
        <LoadError title="Não foi possível carregar a lista de desejos" onRetry={retry} />
      ) : !data ? (
        <div role="status" className={GRID}>
          <span className="sr-only">Carregando a lista de desejos…</span>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-80" />
          ))}
        </div>
      ) : (
        <Loaded data={data} />
      )}
    </Page>
  );
}
