"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import Link from "next/link";
import { type ReactElement, type ReactNode, use, useEffect, useRef, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { gameTitle } from "@/components/game-link";
import { Skeleton } from "@/components/ui/skeleton";
import { MenuOpen } from "@/features/games/game-status";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Resposta de GET /api/store/:id. Espelha worker/steam.ts. */
type StoreDetails = {
  about: string | null;
  tags: string[];
  developer: string | null;
  releasedAt: number | null;
  reviews: { positive: number; count: number } | null;
  trailer: { type: string; url: string }[];
  /** Banner largo, para os jogos novos que não o têm no endereço antigo. */
  bannerUrl: string | null;
};

// São dados públicos da loja: basta buscar uma vez por visita.
const loaded = new Map<number, Promise<StoreDetails>>();
function load(appId: number) {
  const known = loaded.get(appId);
  if (known) return known;
  const request = api<StoreDetails>(`/store/${appId}`);
  loaded.set(appId, request);
  request.catch(() => loaded.delete(appId));
  return request;
}

/** Detalhes da loja: undefined enquanto carrega, null quando não há. */
export function useStoreDetails(appId: number) {
  const [result, setResult] = useState<{ appId: number; details: StoreDetails | null }>();
  useEffect(() => {
    let current = true;
    const show = (details: StoreDetails | null) => current && setResult({ appId, details });
    load(appId).then(show, () => show(null));
    return () => {
      current = false;
    };
  }, [appId]);
  return result?.appId === appId ? result.details : undefined;
}

export function Tags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Gêneros" className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li key={tag} className="rounded-sm bg-foreground/10 px-2 py-1 text-xs">
          {tag}
        </li>
      ))}
    </ul>
  );
}

/** Quem pediu menos animação ou economia de dados fica só com a capa. */
const canPlay = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** Cobre a imagem de trás só quando o vídeo começa de fato, para não piscar. */
export function TrailerVideo({
  sources,
  className,
  videoClassName,
}: {
  sources: StoreDetails["trailer"];
  className?: string;
  videoClassName: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [allowed] = useState(canPlay);
  if (!allowed || sources.length === 0) return null;
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 transition-opacity duration-250 ease-out",
        !playing && "opacity-0",
        className,
      )}
    >
      <video
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        onPlaying={() => setPlaying(true)}
        className={videoClassName}
      >
        {sources.map(({ type, url }) => (
          <source key={url} type={type} src={url} />
        ))}
      </video>
    </div>
  );
}

export const Trailer = ({
  imageUrl,
  sources,
}: {
  imageUrl: string | null;
  sources: StoreDetails["trailer"];
}) => (
  <div className="relative">
    <GameCover src={imageUrl} className="w-full rounded-none" />
    <TrailerVideo sources={sources} videoClassName="size-full object-cover" />
  </div>
);

type ShowcaseGame = { appId: number; name: string | null; imageUrl: string | null };

function Content({
  game,
  link,
  action,
}: {
  game: ShowcaseGame;
  link: ReactElement;
  action: ReactNode;
}) {
  const details = useStoreDetails(game.appId);
  const facts = [
    details?.developer,
    details?.releasedAt && `lançado em ${new Date(details.releasedAt * 1000).getFullYear()}`,
  ].filter(Boolean);
  return (
    <>
      <Trailer imageUrl={game.imageUrl} sources={details?.trailer ?? []} />
      <div className="flex flex-col gap-3 p-4">
        <div>
          <p className="text-xl leading-tight type-title wrap-break-word">{link}</p>
          {facts.length > 0 && (
            <p className="pt-1 text-sm text-muted-foreground">{facts.join(", ")}</p>
          )}
        </div>
        {details === undefined && (
          <div role="status" className="flex flex-col gap-2">
            <span className="sr-only">Carregando detalhes…</span>
            <Skeleton className="h-6 w-3/4 bg-foreground/10" />
            <Skeleton className="h-16 bg-foreground/10" />
          </div>
        )}
        {details === null && (
          <p className="text-sm text-muted-foreground">
            A loja da Steam não tem detalhes deste jogo agora.
          </p>
        )}
        {details && <Tags tags={details.tags} />}
        {details?.about && <p className="line-clamp-5 text-sm text-pretty">{details.about}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {details?.reviews &&
              `${details.reviews.positive}% positivas em ${details.reviews.count.toLocaleString("pt-BR")} avaliações`}
          </p>
          <div className="relative z-10">{action}</div>
        </div>
      </div>
    </>
  );
}

const COVER = '[data-slot="game-cover"]';

/**
 * Com o mouse parado no link, a capa se expande sobre a fileira com trailer, gêneros e sinopse.
 * O link precisa estar dentro de "group/game", junto da capa. No toque, vale só o link.
 */
export function Showcase({
  game,
  href,
  external = false,
  action,
  children,
}: {
  game: ShowcaseGame;
  href: string;
  external?: boolean;
  action: ReactNode;
  children: ReactElement;
}) {
  const trigger = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  // O menu do botão direito fecha a prévia, e ela não abre por cima dele.
  const menuOpen = use(MenuOpen);
  if (menuOpen && open) setOpen(false);
  // Cobre o cartão inteiro: quem clicar na capa expandida vai para o mesmo lugar.
  const link = external ? (
    <a href={href} target="_blank" rel="noreferrer" className="after:absolute after:inset-0">
      {gameTitle(game)}
    </a>
  ) : (
    <Link href={href} prefetch={false} className="after:absolute after:inset-0">
      {gameTitle(game)}
    </Link>
  );
  return (
    <PreviewCard.Root open={open} onOpenChange={(next) => setOpen(next && !menuOpen)}>
      <PreviewCard.Trigger ref={trigger} delay={350} closeDelay={100} render={children} />
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          className="z-30"
          anchor={() => trigger.current?.closest(".group\\/game")?.querySelector(COVER) ?? null}
          // Fica por cima da capa, e não embaixo dela: parece que ela cresceu.
          sideOffset={({ anchor }) => -anchor.height - 12}
          collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
          collisionPadding={{ top: 72, right: 12, bottom: 12, left: 12 }}
        >
          <PreviewCard.Popup
            data-slot="showcase"
            className="relative w-[max(26rem,calc(var(--anchor-width)+2.5rem))] max-w-(--available-width) origin-center overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-2xl shadow-black transition-[opacity,scale] duration-200 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.96] data-starting-style:opacity-0"
          >
            <Content game={game} link={link} action={action} />
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
