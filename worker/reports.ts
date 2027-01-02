import { HttpError, readJson, strictObject } from "./http";

const LIMITS = { page: 100, message: 300, stack: 2000 };

/**
 * Falha no navegador de alguém. Vai só para o registro do servidor, sem dizer de quem: serve para
 * consertar o site, e não para acompanhar a pessoa.
 */
export async function reportError(request: Request) {
  const fields = strictObject(await readJson(request, 10_000), Object.keys(LIMITS));
  const report: Record<string, string> = {};
  for (const [name, limit] of Object.entries(LIMITS)) {
    const value = fields[name];
    if (typeof value !== "string") throw new HttpError(400, "invalid_fields");
    report[name] = value.slice(0, limit);
  }
  console.error("Falha no navegador", JSON.stringify(report));
  return new Response(null, { status: 204 });
}
