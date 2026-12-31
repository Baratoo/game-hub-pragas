"use client";

import Image from "next/image";
import { useState } from "react";

import { GameCover } from "@/components/game-cover";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/features/history/format";
import { LoadError } from "@/features/history/messages";
import { Section } from "@/features/shell/page";
import { storeUrl } from "@/lib/links";

import type { StorePage, StoreResponse } from "./types";
import type { GameData } from "./use-game-data";

const FIRST_DLCS = 8;
const FEATURES_SHOWN = 14;
/** A loja guarda cada imagem também em 600x338. */
const thumbnail = (url: string) => url.replace(/\.(jpg|png)(\?|$)/, ".600x338.$1$2");

function Screenshots({ urls }: { urls: string[] }) {
  return (
    <Section id="imagens" title="Imagens">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {urls.map((url, index) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-sm outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-150 focus-visible:outline-ring pointer-fine:hover:outline-foreground/70"
            >
              <Image
                src={thumbnail(url)}
                alt={`Imagem ${index + 1} do jogo, abrir em tamanho original`}
                width={600}
                height={338}
                unoptimized
                className="aspect-video w-full rounded-sm bg-muted object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Dlcs({ dlcs }: { dlcs: NonNullable<StorePage["dlcs"]> }) {
  const [all, setAll] = useState(false);
  const { items, total } = dlcs;
  return (
    <Section
      id="dlcs"
      title="Conteúdo adicional"
      about={`${total.toLocaleString("pt-BR")} ${total === 1 ? "item" : "itens"} na loja. A Steam não informa quais você tem.`}
    >
      <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {(all ? items : items.slice(0, FIRST_DLCS)).map((dlc) => (
          <li key={dlc.appId} className="group/game relative flex items-center gap-3">
            <GameCover src={dlc.imageUrl} small className="w-28" />
            <a
              data-game-link
              href={storeUrl(dlc.appId)}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 text-sm font-semibold wrap-anywhere outline-none after:absolute after:inset-0 after:rounded-sm hover:underline hover:underline-offset-4 focus-visible:after:ring-3 focus-visible:after:ring-ring"
            >
              {dlc.name}
            </a>
          </li>
        ))}
      </ul>
      {!all && items.length > FIRST_DLCS && (
        <Button variant="secondary" className="self-start" onClick={() => setAll(true)}>
          Mostrar os {items.length} itens
        </Button>
      )}
    </Section>
  );
}

function Sheet({ page }: { page: StorePage }) {
  const { reviews } = page;
  const rows: [string, string | false | null][] = [
    [
      "Avaliações na Steam",
      reviews &&
        `${reviews.label ? `${reviews.label}: ` : ""}${reviews.positive}% positivas, de ${reviews.total.toLocaleString("pt-BR")}`,
    ],
    ["Lançamento", page.releasedAt !== null && formatDate(page.releasedAt)],
    ["Desenvolvedora", page.developers.join(", ")],
    ["Distribuidora", page.publishers.join(", ")],
    ["Modos de jogo", page.modes.join(", ")],
    ["Gêneros e marcadores", page.tags.slice(0, 10).join(", ")],
    ["Recursos", page.features.slice(0, FEATURES_SHOWN).join(", ")],
  ];
  return (
    <dl className="flex flex-col text-sm">
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label} className="flex flex-col gap-0.5 border-t py-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

/** O que a loja da Steam diz do jogo. O que ela não informa simplesmente não aparece. */
export function GameAbout({ source }: { source: GameData<StoreResponse> }) {
  const { data, status, retry } = source;
  if (status === "error") {
    return <LoadError title="A loja da Steam não respondeu" onRetry={retry} />;
  }
  if (!data) {
    return (
      <div role="status">
        <span className="sr-only">Carregando dados da loja…</span>
        <Skeleton className="h-72" />
      </div>
    );
  }
  const { page } = data;
  if (!page) {
    return (
      <p className="max-w-prose text-muted-foreground">
        A loja da Steam não tem mais a página deste jogo, então não há descrição nem imagens.
      </p>
    );
  }
  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14">
      <div className="flex min-w-0 flex-col gap-10">
        {page.description && (
          <Section id="descricao" title="Descrição">
            <p className="max-w-[70ch] text-lg text-pretty">{page.description}</p>
          </Section>
        )}
        {page.screenshots.length > 0 && <Screenshots urls={page.screenshots} />}
        {page.dlcs === null ? (
          <p className="text-sm text-muted-foreground">
            A loja não informou o conteúdo adicional agora. O site tenta de novo mais tarde.
          </p>
        ) : (
          page.dlcs.items.length > 0 && <Dlcs dlcs={page.dlcs} />
        )}
      </div>
      <Section id="ficha" title="Ficha" className="gap-3">
        <Sheet page={page} />
        {data.checkedAt && (
          <p className="text-sm text-muted-foreground">
            {data.stale ? "A loja não respondeu agora. Dados de " : "Dados da loja de "}
            {formatDate(data.checkedAt)}.
          </p>
        )}
      </Section>
    </div>
  );
}
