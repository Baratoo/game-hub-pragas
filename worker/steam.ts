import { HttpError } from "./http";

// Conversa com os servidores da Steam. Entrada: OpenID 2.0, sem chave e sem senha.
// https://partner.steamgames.com/doc/features/auth#website

const OPENID_NS = "http://specs.openid.net/auth/2.0";
const SELECT = "http://specs.openid.net/auth/2.0/identifier_select";
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/;
const SIGNED = ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce"];
const NONCE_MAX_AGE = 5 * 60;

export function loginUrl(openidUrl: string, returnTo: string): string {
  const url = new URL(openidUrl);
  url.search = new URLSearchParams({
    "openid.ns": OPENID_NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": new URL(returnTo).origin,
    "openid.identity": SELECT,
    "openid.claimed_id": SELECT,
  }).toString();
  return url.toString();
}

/**
 * Confere a resposta da Steam e devolve o SteamID. Primeiro valida tudo aqui; depois
 * pergunta à própria Steam se a assinatura é dela. Sem essa segunda parte, qualquer
 * pessoa poderia montar um endereço dizendo ser outra.
 */
export async function verifyLogin(
  openidUrl: string,
  params: URLSearchParams,
  returnTo: string,
  now: number,
): Promise<{ steamId: string; nonce: string; nonceExpiresAt: number }> {
  const invalid = () => new HttpError(400, "invalid_login");
  const get = (name: string) => {
    const values = params.getAll(`openid.${name}`);
    if (values.length !== 1 || !values[0]) throw invalid();
    return values[0];
  };

  const signed = get("signed").split(",");
  const steamId = CLAIMED_ID.exec(get("claimed_id"))?.[1];
  const nonce = get("response_nonce");
  const nonceTime = Date.parse(nonce.slice(0, 20)) / 1000;
  if (
    get("ns") !== OPENID_NS ||
    get("mode") !== "id_res" ||
    get("op_endpoint") !== openidUrl ||
    get("return_to") !== returnTo ||
    get("identity") !== get("claimed_id") ||
    !steamId ||
    !SIGNED.every((field) => signed.includes(field)) ||
    nonce.length > 255 ||
    !(Math.abs(now - nonceTime) <= NONCE_MAX_AGE)
  ) {
    throw invalid();
  }

  const body = new URLSearchParams();
  for (const [key, value] of params) if (key.startsWith("openid.")) body.append(key, value);
  body.set("openid.mode", "check_authentication");
  const response = await fetch(openidUrl, {
    method: "POST",
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!response?.ok) {
    console.error("Steam recusou a conferência da entrada", response?.status ?? "sem resposta");
    throw new HttpError(502, "steam_unavailable");
  }
  if (!/^is_valid:true$/m.test(await response.text())) throw invalid();
  return { steamId, nonce, nonceExpiresAt: now + 2 * NONCE_MAX_AGE };
}

/** Nome público do perfil. É só um enfeite: se falhar, a entrada continua. */
export async function fetchProfileName(profileUrl: string, steamId: string) {
  try {
    const response = await fetch(`${profileUrl}${steamId}?xml=1`, {
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;
    const name = /<steamID><!\[CDATA\[([^\]]{1,64})\]\]><\/steamID>/.exec(await response.text());
    return name?.[1] ?? null;
  } catch {
    return null;
  }
}

const IMAGES = "https://shared.akamai.steamstatic.com/store_item_assets/";

type StoreItem = {
  appid?: unknown;
  name?: unknown;
  assets?: { asset_url_format?: unknown; header?: unknown };
};

/**
 * Nomes e capas de vários jogos em uma só consulta à loja da Steam. Endereço público, mas
 * sem documentação oficial. Jogo sem página na loja não vem na resposta.
 */
export async function fetchGames(storeUrl: string, appIds: number[]) {
  const url = new URL(storeUrl);
  url.searchParams.set(
    "input_json",
    JSON.stringify({
      ids: appIds.map((appid) => ({ appid })),
      context: { language: "brazilian", country_code: "BR" },
      data_request: { include_assets: true },
    }),
  );
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`loja respondeu ${response.status}`);
  const body: { response?: { store_items?: StoreItem[] } } | null = await response.json();
  const items = body?.response?.store_items;
  // Sem a lista, a resposta não diz nada sobre os jogos: tenta de novo depois.
  if (!Array.isArray(items)) throw new Error("loja respondeu sem a lista de jogos");

  const games = new Map<number, { name: string; imageUrl: string }>();
  for (const { appid, name, assets } of items) {
    const { asset_url_format: format, header } = assets ?? {};
    if (typeof appid !== "number" || typeof name !== "string") continue;
    if (typeof format !== "string" || typeof header !== "string") continue;
    const image = URL.parse(IMAGES + format.replace("${FILENAME}", () => header));
    if (image) games.set(appid, { name: name.slice(0, 200), imageUrl: image.toString() });
  }
  return games;
}
