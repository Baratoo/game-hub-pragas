"use client";

import { useEffect, useRef, useState } from "react";

import { GameBanner } from "@/components/game-banner";
import { GameCover } from "@/components/game-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { GENRES } from "@/features/games/catalog";
import { formatDate } from "@/features/history/format";
import { Tags, TrailerVideo, useStoreDetails } from "@/features/home/showcase";
import { GameMenu } from "@/features/games/game-menu";
import { WishMark } from "@/features/wishes/wish-mark";
import { cn } from "@/lib/utils";

import { PriceTag } from "./price";
import { SteamLink } from "./steam-link";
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

/** Linhas reservadas desde o início: a página não pula quando o texto chega. */
function About({ appId }: { appId: number }) {
  const details = useStoreDetails(appId);
  if (details === undefined) return <Skeleton className="h-full bg-foreground/5" />;
  return <p className="line-clamp-3 max-w-[60ch] text-pretty 2xl:line-clamp-4">{details?.about}</p>;
}

function Details({
  item,
  now,
  active,
  half,
}: {
  item: Banner;
  now: number;
  active: boolean;
  half: boolean;
}) {
  const { game } = item;
  return (
    <div
      // Todos ocupam o mesmo espaço: trocar de destaque não empurra a página.
      aria-hidden={!active}
      className={cn(
        "col-start-1 row-start-1 flex min-w-0 flex-col gap-3",
        !half && "2xl:gap-4 3xl:max-w-4xl 3xl:gap-5 3xl:text-xl",
        !active && "invisible",
      )}
    >
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground 3xl:text-base">
        {!half && (
          <span className="rounded-sm bg-shop px-2 py-0.5 text-xs font-bold tracking-wide text-white uppercase">
            Destaque
          </span>
        )}
        <span className="text-pretty">{bannerText(item, now)}</span>
      </p>
      <h3
        title={game.name}
        className={cn(
          "line-clamp-2 text-3xl leading-[1.1] type-title wrap-anywhere 2xl:text-4xl",
          !half && "mt-1 3xl:text-6xl",
        )}
      >
        {game.name}
      </h3>
      {game.reviews && (
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">{game.reviews.positive}% positivas</span>{" "}
          em {game.reviews.count.toLocaleString("pt-BR")} avaliações
        </p>
      )}
      {!half && (
        <div className="h-[3lh] text-foreground/85 2xl:h-[4lh]">
          {active && <About appId={game.appId} />}
        </div>
      )}
      <div className="3xl:[&_li]:text-sm">
        <Tags tags={genresOf(game.tags)} />
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pt-3">
        <PriceTag game={game} now={now} large />
        <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
          <WishMark appId={game.appId} className="px-0 text-sm" />
          <SteamLink game={game} large className="max-sm:w-full" />
        </div>
      </div>
    </div>
  );
}

/** O vídeo inteiro, sempre à esquerda da divisão inclinada. */
const BannerTrailer = ({ appId }: { appId: number }) => (
  <TrailerVideo
    sources={useStoreDetails(appId)?.trailer ?? []}
    // Em meia página não há divisão inclinada.
    className="bg-black/80 group-data-half/highlights:pr-0 xl:pr-12"
    videoClassName="size-full object-contain xl:mask-r-from-96% group-data-half/highlights:mask-none"
  />
);

/** O destaque escolhido por último: quem volta para a Loja encontra o mesmo, se ele ainda estiver lá. */
let lastChosen: number | null = null;

/** Reserva para quando não há transição, e portanto nenhum aviso de que ela acabou. */
const ART_FADE = 600;
/** Imagem que demora mais que isto não segura a troca. */
const ART_PATIENCE = 1500;

/**
 * Arte ou trailer de um destaque. Só aparece com a imagem pronta, por cima do destaque anterior, e
 * avisa quando já o cobriu: sem isso, cada clique deixava o espaço vazio por um instante.
 */
function Art({
  game,
  attention,
  onCover,
}: {
  game: Banner["game"];
  attention: boolean;
  onCover: (appId: number) => void;
}) {
  const [ready, setReady] = useState(false);
  const { appId } = game;
  useEffect(() => {
    const timer = setTimeout(
      () => (ready ? onCover(appId) : setReady(true)),
      ready ? ART_FADE : ART_PATIENCE,
    );
    return () => clearTimeout(timer);
  }, [ready, appId, onCover]);
  return (
    <div
      data-slot="highlight-art"
      onTransitionEnd={({ target, currentTarget }) => {
        if (ready && target === currentTarget) onCover(appId);
      }}
      className={cn(
        "absolute inset-0 transition-opacity duration-200 ease-out",
        !ready && "opacity-0",
      )}
    >
      <GameBanner
        game={game}
        sources={[game.bannerUrl]}
        onLoad={() => setReady(true)}
        className="absolute inset-0"
      />
      {ready && attention && <DelayedTrailer appId={appId} />}
    </div>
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

/**
 * Se o mouse está parado nos destaques, ou o foco do teclado. No toque, nunca. Depois de um clique,
 * continua valendo fora dali, até a pessoa chegar às fileiras de baixo.
 */
function useAttention() {
  const area = useRef<HTMLDivElement>(null);
  const [inside, setInside] = useState(false);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (!pinned) return;
    // Outra seção pode abrir a própria prévia, e só um trailer toca por vez.
    const release = ({ target }: Event) => {
      const section = target instanceof Element && target.closest("section");
      if (section && !section.contains(area.current)) setPinned(false);
    };
    document.addEventListener("pointerover", release);
    document.addEventListener("focusin", release);
    return () => {
      document.removeEventListener("pointerover", release);
      document.removeEventListener("focusin", release);
    };
  }, [pinned]);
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
  return { area, attention: inside || pinned, pin: () => setPinned(true), props };
}

/**
 * Um destaque por vez, trocado só pela pessoa, nas capas embaixo. O trailer toca no lugar da arte
 * enquanto há mouse ou foco ali e, depois de um clique, até a pessoa chegar às fileiras de baixo.
 */
export function Highlights({
  banners,
  now,
  half = false,
}: {
  banners: Banner[];
  now: number;
  /** Meia página: a arte fica em cima do texto, sem a sinopse. */
  half?: boolean;
}) {
  // Pelo jogo, e não pela posição: se a lista mudar, a escolha continua no mesmo jogo.
  const [chosen, setChosen] = useState(lastChosen);
  /** O que já cobre o espaço inteiro. Fica por baixo até o próximo aparecer. */
  const [covering, setCovering] = useState<number | null>(null);
  const { area, attention, pin, props } = useAttention();
  const current = banners.find(({ game }) => game.appId === chosen) ?? banners[0];
  if (!current) return null;
  const below = banners.find(({ game }) => game.appId === covering);
  const layers = below && below !== current ? [below, current] : [current];
  return (
    <div
      ref={area}
      {...props}
      data-half={half || undefined}
      className="group/highlights flex flex-col gap-4"
    >
      <GameMenu
        game={current.game}
        render={<div />}
        className={cn(
          "grid overflow-hidden",
          half
            ? "grow grid-rows-[auto_1fr] rounded-lg bg-card"
            : "rounded-xl border bg-card xl:grid-cols-[55%_45%] min-[90rem]:grid-cols-[58%_42%] 3xl:grid-cols-2",
        )}
      >
        {/* A altura do trailer, 16:9 sem a divisão. Se o texto precisar de mais, a arte acompanha. */}
        <div
          className={cn(
            "relative aspect-460/215",
            half
              ? "sm:aspect-5/2"
              : "sm:aspect-video xl:aspect-auto xl:before:mr-12 xl:before:block xl:before:aspect-video",
          )}
        >
          {layers.map(({ game }) => (
            <Art key={game.appId} game={game} attention={attention} onCover={setCovering} />
          ))}
        </div>
        {/* No computador, o painel entra na arte com um corte inclinado e um fio roxo. */}
        <div
          aria-live="polite"
          className={cn(
            "relative isolate grid p-5",
            half
              ? "sm:p-6"
              : [
                  "sm:p-7 xl:-ml-12 xl:pl-20 3xl:py-10 3xl:pr-12 3xl:pl-24",
                  "xl:before:absolute xl:before:inset-0 xl:before:-z-10 xl:before:bg-shop xl:before:[clip-path:polygon(3rem_0,100%_0,100%_100%,0_100%)]",
                  "xl:after:absolute xl:after:inset-0 xl:after:left-0.75 xl:after:-z-10 xl:after:bg-card xl:after:[clip-path:polygon(3rem_0,100%_0,100%_100%,0_100%)]",
                ],
          )}
        >
          {banners.map((item) => (
            <Details
              key={item.game.appId}
              item={item}
              now={now}
              active={item === current}
              half={half}
            />
          ))}
        </div>
      </GameMenu>
      {banners.length > 1 && (
        <div
          role="group"
          aria-label="Escolher o destaque"
          // No celular, as capas rolam para o lado. A folga deixa o contorno do foco aparecer.
          className="-m-1 flex [scrollbar-width:none] justify-center-safe gap-2 overflow-x-auto p-1 sm:gap-3 xl:gap-4"
        >
          {banners.map(({ game }) => (
            <GameMenu
              key={game.appId}
              game={game}
              button={null}
              render={
                <button
                  type="button"
                  aria-label={game.name}
                  aria-pressed={game.appId === current.game.appId}
                  title={game.name}
                  onClick={({ currentTarget, nativeEvent }) => {
                    if ((nativeEvent as PointerEvent).pointerType === "mouse") pin();
                    lastChosen = game.appId;
                    setChosen(game.appId);
                    // Logo que a página abre, a primeira arte ainda não avisou que cobre o espaço.
                    setCovering((appId) => appId ?? current.game.appId);
                    currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                  }}
                  onPointerEnter={() => warm(game.bannerUrl)}
                  onFocus={() => warm(game.bannerUrl)}
                />
              }
              className="group/thumb max-w-60 min-w-32 flex-1 rounded-md border-2 border-transparent p-0.5 transition-[border-color,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-shop-vivid motion-safe:active:scale-[0.97] 3xl:max-w-72"
            >
              <GameCover
                src={game.imageUrl}
                className="w-full opacity-50 transition-opacity duration-150 ease-out group-hover/thumb:opacity-100 group-aria-pressed/thumb:opacity-100"
              />
            </GameMenu>
          ))}
        </div>
      )}
    </div>
  );
}
