"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { LoadError } from "@/features/history/messages";
import { Page, Section } from "@/features/shell/page";
import { api, ApiError, loginPath } from "@/lib/api";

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
    <Section
      id="pessoas"
      title="Quem pode entrar"
      about="Cada pessoa entra com a própria conta da Steam e vê só os próprios dados."
    >
      <div className="grid items-start gap-10 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {notice && !notice.error && (
            <Alert role="status">
              <AlertDescription className="text-foreground">{notice.text}</AlertDescription>
            </Alert>
          )}
          {people.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma pessoa liberada por aqui ainda.</p>
          ) : (
            <ul className="divide-y border-y">
              {people.map((person) => (
                <li
                  key={person.steamId}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold wrap-anywhere">{label(person)}</h3>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {person.steamId}, {person.joined ? "já entrou" : "ainda não entrou"}
                    </p>
                  </div>
                  {confirming === person.steamId ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm">
                        O acesso acaba na hora. Os dados dela ficam guardados.
                      </p>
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
        </div>
        <form onSubmit={add} className="order-first flex flex-col gap-4 rounded-lg bg-card p-6">
          <Field data-invalid={notice?.error || undefined}>
            <FieldLabel htmlFor="perfil">SteamID ou link do perfil</FieldLabel>
            <Input
              id="perfil"
              name="perfil"
              value={profile}
              onChange={(event) => setProfile(event.target.value)}
              required
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="perfil-ajuda"
              aria-invalid={notice?.error || undefined}
              className="h-11"
            />
            {notice?.error && <FieldError>{notice.text}</FieldError>}
            <FieldDescription id="perfil-ajuda">
              Peça à pessoa para abrir o perfil dela na Steam, clicar com o botão direito na página
              e escolher Copiar URL da página.
            </FieldDescription>
          </Field>
          <Button type="submit" size="lg" disabled={sending}>
            {sending && <Spinner data-icon="inline-start" />}
            {sending ? "Procurando…" : "Liberar entrada"}
          </Button>
        </form>
      </div>
    </Section>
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
    <Page title="Configurações">
      {typeof state === "object" && <People initial={state} />}
      {state === "loading" && (
        <div role="status">
          <span className="sr-only">Carregando…</span>
          <Skeleton className="h-64" />
        </div>
      )}
      {state === "out" && (
        <div role="status" className="flex flex-col items-start gap-4">
          <p>Sua entrada venceu. Entre com a Steam para abrir as configurações.</p>
          <a className={buttonVariants({ size: "lg" })} href={loginPath()}>
            Entrar com a Steam
          </a>
        </div>
      )}
      {state === "denied" && (
        <p role="status">Só os responsáveis pelo site podem liberar pessoas.</p>
      )}
      {state === "error" && (
        <LoadError
          title="Não foi possível carregar as configurações"
          onRetry={() => {
            setState("loading");
            void load();
          }}
        />
      )}
    </Page>
  );
}
