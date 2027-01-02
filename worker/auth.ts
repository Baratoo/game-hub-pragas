import { isInvited } from "./db/people";
import * as db from "./db/queries";
import { cookie, HttpError, now, randomToken, readCookie, sha256 } from "./http";
import { fetchProfileName, loginUrl, verifyLogin } from "./steam";

const SESSION_COOKIE = "__Host-ghp_session";
const LOGIN_COOKIE = "__Host-ghp_login";
const DAY = 24 * 60 * 60;
const SESSION_SECONDS = 30 * DAY;
const NEXT_PATH = /^\/conectar\?[\w=&%.-]{1,400}$/;

/** Responsáveis: os SteamIDs do segredo. Entram sempre e liberam outras pessoas pelo site. */
export const isAdmin = (env: Env, steamId: string) =>
  env.ALLOWED_STEAM_IDS.split(",").some((id) => id.trim() === steamId);

function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 302, headers });
}

const callbackUrl = (origin: string, state: string) =>
  `${origin}/api/auth/steam/callback?state=${state}`;

/** Leva à Steam. O "state" fica também em um cookie: só este navegador conclui a entrada. */
export function startLogin(url: URL, env: Env): Response {
  const state = randomToken();
  const next = url.searchParams.get("next") ?? "";
  const target = NEXT_PATH.test(next) ? encodeURIComponent(next) : "";
  return redirect(loginUrl(env.STEAM_OPENID_URL, callbackUrl(url.origin, state)), [
    cookie(LOGIN_COOKIE, `${state}.${target}`, 10 * 60),
  ]);
}

export async function finishLogin(request: Request, url: URL, env: Env): Promise<Response> {
  const clear = cookie(LOGIN_COOKIE, "", 0);
  try {
    const saved = readCookie(request, LOGIN_COOKIE) ?? "";
    const dot = saved.indexOf(".");
    const state = saved.slice(0, dot);
    if (dot < 1 || url.searchParams.get("state") !== state) {
      throw new HttpError(400, "invalid_login");
    }
    const time = now();
    const login = await verifyLogin(
      env.STEAM_OPENID_URL,
      url.searchParams,
      callbackUrl(url.origin, state),
      time,
    );
    if (!(await db.useNonce(env.DB, login.nonce, login.nonceExpiresAt))) {
      throw new HttpError(400, "invalid_login");
    }
    if (!isAdmin(env, login.steamId) && !(await isInvited(env.DB, login.steamId)))
      throw new HttpError(403, "not_allowed");

    const name = await fetchProfileName(env.STEAM_PROFILE_URL, login.steamId);
    const userId = await db.saveUser(env.DB, login.steamId, name, time);
    const token = randomToken();
    await db.createWebSession(env.DB, userId, await sha256(token), time + SESSION_SECONDS);
    const next = decodeURIComponent(saved.slice(dot + 1));
    return redirect(NEXT_PATH.test(next) ? next : "/", [
      cookie(SESSION_COOKIE, token, SESSION_SECONDS),
      clear,
    ]);
  } catch (error) {
    // A pessoa está em uma navegação: volta ao site com uma explicação.
    if (error instanceof HttpError) return redirect(`/?erro=${error.code}`, [clear]);
    throw error;
  }
}

export async function requireUser(request: Request, env: Env): Promise<db.WebUser> {
  const token = readCookie(request, SESSION_COOKIE);
  const user = token && (await db.findWebUser(env.DB, await sha256(token), now()));
  // Conferido a cada chamada: retirar alguém da lista vale na hora.
  if (!user || !(user.invited || isAdmin(env, user.steamId)))
    throw new HttpError(401, "login_required");
  return user;
}

/**
 * Quem usa o site não precisa entrar de novo: a entrada volta a valer 30 dias, no máximo uma vez por
 * dia. Sem uso, ela continua vencendo. Devolve o cookie a enviar, ou null quando ainda é cedo.
 */
export async function renewLogin(request: Request, env: Env, user: db.WebUser) {
  const time = now();
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || user.expiresAt > time + SESSION_SECONDS - DAY) return null;
  const renewed = await db.extendWebSession(env.DB, await sha256(token), time + SESSION_SECONDS);
  return renewed ? cookie(SESSION_COOKIE, token, SESSION_SECONDS) : null;
}

export async function logout(request: Request, env: Env): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await db.deleteWebSession(env.DB, await sha256(token));
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": cookie(SESSION_COOKIE, "", 0) },
  });
}

/** Coletor: identifica o computador pelo token próprio, nunca pelo cookie do site. */
export async function requireDevice(request: Request, env: Env) {
  const token = /^Bearer ([\w-]{43})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  const device = token && (await db.findDeviceUser(env.DB, await sha256(token)));
  if (!device || !(device.invited || isAdmin(env, device.steamId)))
    throw new HttpError(401, "device_revoked");
  // O coletor só informa a versão a partir da 0.4.0. Texto fora do formato vale como não informado.
  const agent = request.headers.get("User-Agent") ?? "";
  const version = /^GameHubColetor\/(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(agent)?.[1] ?? null;
  return { ...device, version };
}
