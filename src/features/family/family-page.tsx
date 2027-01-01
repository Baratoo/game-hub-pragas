"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAccount } from "@/features/account/account";
import { CollectorNotice } from "@/features/account/collector-notice";
import { fromFamilyLink } from "@/features/games/catalog";
import { LoadError, SignedOut } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { DealsProvider, NewProvider, SillyProvider, TopProvider } from "@/features/shop/data";
import { collectorState } from "@/lib/collector";

import { type FamilyResponse, GroupProvider, useFamily, WishlistProvider } from "./data";
import { readGames } from "./family";
import { GroupSections } from "./group-sections";
import { StaleFamily } from "./stale-family";
import { Wishlist } from "./wishlist-section";

/** Como conectar. O QR Code só existe no coletor: o site nunca vê a sessão da Steam. */
function HowToConnect() {
  const ready = collectorState(useAccount().me.devices, "family") === "ready";
  return (
    <Section id="conectar" title="Falta conectar a família">
      <CollectorNotice need="family" />
      <div className="flex max-w-prose flex-col gap-4 text-muted-foreground">
        <p>
          Se alguém da sua família Steam já conectou, os jogos aparecem sozinhos, aqui e na
          Biblioteca. Senão, basta uma pessoa fazer isto uma vez:
        </p>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-foreground">
          {!ready && <li>Instale ou atualize o coletor, como no aviso acima.</li>}
          <li>
            Clique com o botão direito no ícone do coletor, perto do relógio, e escolha “Conectar a
            Família Steam”.
          </li>
          <li>No celular, abra o aplicativo da Steam, toque no escudo e leia o QR Code.</li>
        </ol>
        <p>A sessão fica só no seu computador. Este site recebe apenas a lista de jogos.</p>
      </div>
    </Section>
  );
}

function Connected({ data }: { data: FamilyResponse & { family: object } }) {
  const games = useMemo(() => readGames(data), [data]);
  return (
    <GroupProvider>
      <DealsProvider>
        <NewProvider>
          <TopProvider>
            <SillyProvider>
              <StaleFamily observedAt={data.family.observedAt} />
              <WishlistProvider>
                <Wishlist members={data.family.members} games={games} />
              </WishlistProvider>
              <GroupSections members={data.family.members} games={games} />
            </SillyProvider>
          </TopProvider>
        </NewProvider>
      </DealsProvider>
    </GroupProvider>
  );
}

/** O que a família joga junto. A lista de jogos dela fica na Biblioteca. */
export function FamilyPage() {
  const { data, status, retry } = useFamily();
  const params = useSearchParams();
  const { replace } = useRouter();
  const family = data?.family;
  // A lista da família já foi aqui: link antigo com filtro abre o mesmo na Biblioteca.
  const moved = fromFamilyLink(new URLSearchParams(params));
  useEffect(() => {
    if (moved) replace(moved);
  }, [moved, replace]);

  return (
    <Page title="Família" about={family?.name}>
      {status === "out" && <SignedOut />}
      {status === "error" && (
        <LoadError title="Não foi possível carregar a família" onRetry={retry} />
      )}
      {(status === "loading" || moved) && (
        <div role="status" className="flex flex-col gap-10">
          <span className="sr-only">Carregando a família…</span>
          <Skeleton className="h-16 max-w-xl" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      )}
      {status === "ready" &&
        !moved &&
        (data && family ? <Connected data={{ ...data, family }} /> : <HowToConnect />)}
    </Page>
  );
}
