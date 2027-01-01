"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { GameBanner } from "@/components/game-banner";
import { GameCover } from "@/components/game-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import { GENRES } from "@/features/games/catalog";
import { formatDate } from "@/features/history/format";
import { Tags, TrailerVideo, useStoreDetails } from "@/features/home/showcase";
import { storeUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

import { PriceTag } from "./price";
import { type Banner, reasonText } from "./taste";

/** Por que este jogo está em destaque. Só fala da pessoa quando a escolha foi mesmo pessoal. */
export function bannerText({ game, because, kind }: Banner, now: number) {
  const reason = because && reasonText(because, now);
  if (kind === "discovery") return "Descoberta, fora do que você costuma jogar";
  if (kind === "launch") {
    const date = game.releasedAt ? `Lançado em ${formatDate(game.releasedAt)}` : "Lançamento";
    return reason ? `${date}. ${reason}` : date;
  }
  if (kind === "deal") return reason ? `Em promoção. ${reason}` : "Em promoção";
  return reason ?? "Em destaque na Steam para todo mundo";
}

const genresOf = (tags: number[]) => tags.flatMap((tag) => GENRES[tag] ?? []).slice(0, 4);

/** Adianta a imagem de quem está sob o mouse ou o foco, para a troca não piscar. */
const warm = (url: string | null) => {
  if (url) new Image().src = url;
};

function Details({ item, now, active }: { item: Banner; now: number; active: boolean }) {
  const { game } = item;
  return (
    <div
      // Todos ocupam o mesmo espaço: trocar de destaque não empurra a página.
      aria-hidden={!active}
      className={cn(
        "col-start-1 row-start-1 flex flex-wrap content-start items-end justify-between gap-x-10 gap-y-5 3xl:content-center",
        !active && "invisible",
      )}
    >
      <div className="flex min-w-0 flex-1 basis-80 flex-col gap-2 3xl:basis-full">
        <p className="text-sm text-pretty text-brand-text">{bannerText(item, now)}</p>
        <h3 className="text-3xl leading-none type-title wrap-anywhere xl:text-4xl">{game.name}</h3>
        {game.reviews && (
          <p className="text-muted-foreground">
            {game.reviews.positive}% positivas em {game.reviews.count.toLocaleString("pt-BR")}{" "}
            avaliações
          </p>
        )}
        <Tags tags={genresOf(game.tags)} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PriceTag game={game} now={now} large />
        <a
          href={storeUrl(game.appId)}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ size: "lg" })}
        >
          Ver na Steam<span className="sr-only">: {game.name}, abre em outra aba</span>
        </a>
      </div>
    </div>
  );
}

/** Inteiro, sem corte: o banner é bem mais largo que o vídeo e fica escurecido atrás. */
function BannerTrailer({ appId }: { appId: number }) {
  const details = useStoreDetails(appId);
  return (
    <TrailerVideo
      sources={details?.trailer ?? []}
      className="flex justify-end bg-card/80"
      videoClassName="aspect-video h-full mask-l-from-85% object-cover"
    />
  );
}

/** Espera um instante: passar por cima ou trocar depressa não baixa vídeo nenhum. */
function DelayedTrailer({ appId }: { appId: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(timer);
  }, []);
  return ready && <BannerTrailer appId={appId} />;
}

/** Se o mouse está parado nos destaques, ou o foco do teclado. No toque, nunca. */
function useAttention() {
  const area = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState(false);
  useEffect(() => {
    if (!inside) return;
    // O mouse foi para outra parte da página: lá pode abrir outra prévia, e só uma toca por vez.
    const leave = ({ pointerType, target }: PointerEvent) => {
      if (pointerType === "mouse" && !area.current?.contains(target as Node)) setInside(false);
    };
    document.addEventListener("pointerover", leave);
    return () => document.removeEventListener("pointerover", leave);
  }, [inside]);
  const props: React.ComponentProps<"div"> = {
    onPointerEnter: ({ pointerType }) => pointerType === "mouse" && setInside(true),
    onPointerLeave: () => setInside(false),
    onFocus: ({ target }) => target.matches(":focus-visible") && setInside(true),
    onBlur: ({ currentTarget, relatedTarget }) =>
      !currentTarget.contains(relatedTarget) &&
      !currentTarget.matches(":hover") &&
      setInside(false),
  };
  return { area, inside, props };
}

/**
 * Um destaque por vez, trocado só pela pessoa: pelas setas ou pelas capas embaixo.
 * O trailer toca no próprio banner enquanto há mouse ou foco ali.
 */
export function Highlights({ banners, now }: { banners: Banner[]; now: number }) {
  const [chosen, setChosen] = useState(0);
  const { area, inside, props } = useAttention();
  const index = Math.min(chosen, banners.length - 1);
  const current = banners[index];
  if (!current) return null;
  const move = (step: number) => setChosen((index + step + banners.length) % banners.length);
  const arrow = (step: 1 | -1) => {
    const Icon = step === 1 ? ChevronRightIcon : ChevronLeftIcon;
    const target = banners[(index + step + banners.length) % banners.length];
    return (
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={step === 1 ? "Próximo destaque" : "Destaque anterior"}
        onClick={() => move(step)}
        onPointerEnter={() => warm(target?.game.bannerUrl ?? null)}
        className="h-auto shrink-0 self-stretch max-sm:hidden"
      >
        <Icon aria-hidden className="size-6" />
      </Button>
    );
  };
  return (
    <div ref={area} {...props} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg bg-card 3xl:grid 3xl:grid-cols-[65%_35%]">
        <div key={current.game.appId} className="relative">
          <GameBanner
            game={current.game}
            sources={[current.game.bannerUrl]}
            className="aspect-460/215 w-full transition-opacity duration-200 ease-out sm:aspect-1920/620 3xl:h-full starting:opacity-0"
          />
          {inside && <DelayedTrailer appId={current.game.appId} />}
        </div>
        <div aria-live="polite" className="grid p-5 sm:p-6 lg:px-8">
          {banners.map((item, position) => (
            <Details key={item.game.appId} item={item} now={now} active={position === index} />
          ))}
        </div>
      </div>
      {banners.length > 1 && (
        <div role="group" aria-label="Escolher o destaque" className="flex gap-2 sm:gap-3">
          {arrow(-1)}
          {banners.map(({ game }, position) => (
            <button
              key={game.appId}
              type="button"
              aria-label={game.name}
              aria-pressed={position === index}
              title={game.name}
              onClick={() => setChosen(position)}
              onPointerEnter={() => warm(game.bannerUrl)}
              onFocus={() => warm(game.bannerUrl)}
              className={cn(
                "group/game relative min-w-0 flex-1 rounded-sm py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring sm:max-w-60",
                "after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-full after:transition-colors after:duration-150",
                position === index
                  ? "after:bg-brand-text"
                  : "after:bg-foreground/15 hover:after:bg-foreground/40",
              )}
            >
              <GameCover
                src={game.imageUrl}
                className={cn(
                  "w-full transition-opacity duration-150",
                  position !== index && "opacity-60 group-hover/game:opacity-100",
                )}
              />
            </button>
          ))}
          {arrow(1)}
        </div>
      )}
    </div>
  );
}
