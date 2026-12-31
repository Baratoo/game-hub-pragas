"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";

import { Mascot } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";

type Person = { steamId: string; name: string | null; joined: boolean };

const ERRORS: Record<string, string> = {
  invalid_profile:
    "Isso não parece um SteamID nem um link de perfil da Steam. Confira e tente de novo.",
  profile_not_found:
    "A Steam não encontrou esse perfil. Confira se copiou o número ou o link inteiro.",
  already_admin: "Essa pessoa já é responsável pelo site e sempre pode entrar.",
  list_full: "A lista chegou ao limite de 20 pessoas. Remova alguém antes de liberar outra.",
  steam_unavailable: "A Steam não respondeu. Espere alguns minutos e tente de novo.",
};

const messageOf = (error: unknown) =>
  (error instanceof ApiError && error.code && ERRORS[error.code]) ||
  "Não foi possível concluir. Confira a internet e tente de novo.";

const label = (person: { steamId: string; name: string | null }) => person.name ?? person.steamId;

function People({ initial }: { initial: Person[] }) {
  const [people, setPeople] = useState(initial);
  const [profile, setProfile] = useState("");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);

  async function add(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setNotice(null);
    try {
      const added = await api<Person>("/people", { method: "POST", body: { profile } });
      const { people: list } = await api<{ people: Person[] }>("/people");
      setPeople(list);
      setProfile("");
      setNotice({ error: false, text: `${label(added)} já pode entrar com a Steam.` });
    } catch (error) {
      setNotice({ error: true, text: messageOf(error) });
    }
    setSending(false);
  }

  async function remove(person: Person) {
    setNotice(null);
    try {
      await api(`/people/${person.steamId}`, { method: "DELETE" });
      setPeople((current) => current.filter((item) => item.steamId !== person.steamId));
      setNotice({ error: false, text: `${label(person)} não pode mais entrar.` });
    } catch (error) {
      setNotice({ error: true, text: messageOf(error) });
    }
    setConfirming(null);
  }

  return (
    <section aria-labelledby="pessoas" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 id="pessoas" className="text-2xl font-bold tracking-tight">
          Quem pode entrar
        </h2>
        <p className="max-w-prose text-muted-foreground">
          Cada pessoa entra com a própria conta da Steam e vê só os próprios dados.
        </p>
      </div>

      <form onSubmit={add} className="flex flex-col items-start gap-3">
        <label htmlFor="perfil" className="font-semibold">
          SteamID ou link do perfil
        </label>
        <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
          <input
            id="perfil"
            value={profile}
            onChange={(event) => setProfile(event.target.value)}
            required
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="perfil-ajuda"
            className="h-11 w-full rounded-md border border-input bg-card px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
          />
          <Button type="submit" size="lg" className="h-11" disabled={sending}>
            {sending ? "Procurando…" : "Liberar entrada"}
          </Button>
        </div>
        <p id="perfil-ajuda" className="max-w-prose text-sm text-muted-foreground">
          Peça à pessoa para abrir o perfil dela na Steam, clicar com o botão direito na página e
          escolher Copiar URL da página.
        </p>
      </form>

      <p role={notice?.error ? "alert" : "status"} className="min-h-6">
        {notice?.text}
      </p>

      {people.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma pessoa liberada por aqui ainda.</p>
      ) : (
        <ul className="divide-y divide-border">
          {people.map((person) => (
            <li
              key={person.steamId}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <h3 className="font-semibold wrap-anywhere">{label(person)}</h3>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {person.steamId}, {person.joined ? "já entrou" : "ainda não entrou"}
                </p>
              </div>
              {confirming === person.steamId ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm">O acesso acaba na hora. Os dados dela ficam guardados.</p>
                  <div className="flex gap-2">
                    <Button variant="destructive" onClick={() => remove(person)}>
                      Confirmar remoção
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirming(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="secondary"
                  aria-label={`Remover ${label(person)}`}
                  onClick={() => setConfirming(person.steamId)}
                >
                  Remover
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Settings() {
  const [state, setState] = useState<Person[] | "loading" | "error" | "out" | "denied">("loading");
  const load = useCallback(
    () =>
      api<{ people: Person[] }>("/people").then(
        ({ people }) => setState(people),
        (error: unknown) => {
          const status = error instanceof ApiError ? error.status : 0;
          setState(status === 401 ? "out" : status === 403 ? "denied" : "error");
        },
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 py-8 sm:py-12">
      <header className="flex flex-col gap-8">
        <Link
          href="/"
          prefetch={false}
          className="flex items-center gap-3 self-start font-extrabold tracking-tight"
        >
          <Mascot className="size-12" />
          {state === "out" ? "Ir para a entrada" : "Voltar ao histórico"}
        </Link>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Configurações</h1>
      </header>
      {typeof state === "object" ? (
        <People initial={state} />
      ) : (
        <div role="status" className="flex flex-col items-start gap-4">
          {state === "loading" && <p className="text-muted-foreground">Carregando…</p>}
          {state === "out" && <p>Entre com a Steam para abrir as configurações.</p>}
          {state === "denied" && <p>Só os responsáveis pelo site podem liberar pessoas.</p>}
          {state === "error" && (
            <>
              <p>Não foi possível carregar. Confira a internet e tente de novo.</p>
              <Button
                onClick={() => {
                  setState("loading");
                  void load();
                }}
              >
                Tentar de novo
              </Button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
