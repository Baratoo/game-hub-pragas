/** Erro esperado: vira uma resposta JSON com o código informado. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export const now = () => Math.floor(Date.now() / 1000);

export function json(data: unknown, init?: ResponseInit): Response {
  const response = Response.json(data, init);
  // Dados pessoais nunca podem ficar em cache.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) {
    throw new HttpError(415, "json_required");
  }
  if (Number(request.headers.get("Content-Length") ?? 0) > maxBytes) {
    throw new HttpError(413, "too_large");
  }
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "too_large");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}

/** Aceita apenas um objeto com exatamente os campos previstos. */
export function strictObject(value: unknown, fields: readonly string[]): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, "invalid_body");
  }
  const keys = Object.keys(value);
  if (keys.length !== fields.length || !keys.every((key) => fields.includes(key))) {
    throw new HttpError(400, "invalid_fields");
  }
  return value as Record<string, unknown>;
}

/** Alterações feitas pelo navegador só valem quando partem do próprio site. */
export function requireSameOrigin(request: Request): void {
  const site = request.headers.get("Sec-Fetch-Site");
  const trusted = site
    ? site === "same-origin"
    : request.headers.get("Origin") === new URL(request.url).origin;
  if (!trusted) throw new HttpError(403, "cross_site");
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/** 256 bits aleatórios: impossível de adivinhar, por isso um hash rápido basta. */
export const randomToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return base64url(new Uint8Array(digest));
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [key, value] = part.trim().split("=", 2);
    if (key === name && value) return value;
  }
  return null;
}

/** O prefixo __Host- obriga HTTPS e impede que outro endereço defina o cookie. */
export const cookie = (name: string, value: string, maxAge: number) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
