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

export const updatesItself = (device: Device) => isAtLeast(device.version, SELF_UPDATING);

/** Basta um computador em dia: é ele que envia o dado. */
export function collectorState(devices: Device[], need: Need): "missing" | "old" | "ready" {
  if (devices.length === 0) return "missing";
  return devices.some((device) => isAtLeast(device.version, NEEDS[need])) ? "ready" : "old";
}
