import type { Device } from "./api";

/**
 * Versão do coletor de que cada parte do site depende. Tela que passar a usar um dado novo do
 * computador ganha uma linha aqui e um <CollectorNotice need="..." />.
 */
export const NEEDS = { family: "0.3.0" } as const;
export type Need = keyof typeof NEEDS;
/** A partir desta versão, o coletor informa a versão e se atualiza sozinho. */
const SELF_UPDATING = "0.4.0";

/** null é um coletor anterior à 0.4.0, que não informava a versão: conta como antigo. */
export function isAtLeast(version: string | null, needed: string) {
  if (version === null) return false;
  const [own, other] = [version, needed].map((text) => text.split(".").map(Number));
  const index = own!.findIndex((part, position) => part !== other![position]);
  return index === -1 || own![index]! > other![index]!;
}

/** A partir desta versão, o coletor atende ao botão do site. */
const OPENS_FROM_SITE = "0.5.0";
/** Registrado no Windows pelo coletor. Só manda procurar a versão publicada: não leva dado nenhum. */
export const UPDATE_LINK = "gamehub-pragas://atualizar";
/** Computador parado há mais que isto não gera aviso. */
const RECENT = 30 * 24 * 60 * 60;

export const opensFromSite = (device: Device) => isAtLeast(device.version, OPENS_FROM_SITE);

export const outdated = (devices: Device[], latest: string, now = Date.now() / 1000) =>
  devices.filter(
    (device) =>
      device.lastSeenAt !== null &&
      now - device.lastSeenAt < RECENT &&
      !isAtLeast(device.version, latest),
  );

export const updatesItself = (device: Device) => isAtLeast(device.version, SELF_UPDATING);

/** O coletor fala com o site pouco depois de cada jogo: um atraso menor que este é normal. */
const SILENCE = 6 * 60 * 60;

/**
 * A Steam registrou um jogo depois do último contato de todos os coletores. Devolve a data desse
 * contato, ou null quando está tudo bem. É só uma pista: o jogo pode ter sido em outro aparelho.
 */
export function silentSince(devices: Device[], lastPlayedAt: number, now = Date.now() / 1000) {
  if (devices.length === 0) return null;
  const contact = Math.max(...devices.map((device) => device.lastSeenAt ?? device.createdAt));
  return lastPlayedAt > contact && now - contact > SILENCE ? contact : null;
}

/** Basta um computador em dia: é ele que envia o dado. */
export function collectorState(devices: Device[], need: Need): "missing" | "old" | "ready" {
  if (devices.length === 0) return "missing";
  return devices.some((device) => isAtLeast(device.version, NEEDS[need])) ? "ready" : "old";
}
