import { requireDevice } from "./auth";
import * as db from "./db/queries";
import { HttpError, json, now, randomToken, readJson, sha256, strictObject } from "./http";

const CODE_SECONDS = 5 * 60;
const HASH = /^[\w-]{43}$/;
const MAX_SESSIONS = 100;
const MAX_DURATION = 24 * 60 * 60;
const STEAM_LAUNCH = 1_063_324_800; // 12/09/2003: nenhuma sessão pode ser anterior

/**
 * Pareamento (mesmo desenho do PKCE, RFC 7636). O coletor cria um segredo e mostra só o
 * resumo dele. O código que volta pelo navegador não serve sem o segredo original.
 */
export async function approvePairing(request: Request, env: Env, user: db.User) {
  const body = strictObject(await readJson(request, 1_000), ["challenge", "deviceName"]);
  const { challenge, deviceName } = body;
  const name = typeof deviceName === "string" ? deviceName.trim() : "";
  if (typeof challenge !== "string" || !HASH.test(challenge) || !name || name.length > 40) {
    throw new HttpError(400, "invalid_fields");
  }
  const code = randomToken();
  await db.createPairingCode(env.DB, user.id, {
    hash: await sha256(code),
    challenge,
    deviceName: name,
    expiresAt: now() + CODE_SECONDS,
  });
  return json({ code }, { status: 201 });
}

export async function finishPairing(request: Request, env: Env) {
  const { code, verifier } = strictObject(await readJson(request, 1_000), ["code", "verifier"]);
  if (typeof code !== "string" || typeof verifier !== "string") {
    throw new HttpError(400, "invalid_fields");
  }
  const time = now();
  const pairing = await db.takePairingCode(env.DB, await sha256(code), time);
  if (!pairing || pairing.challenge !== (await sha256(verifier))) {
    throw new HttpError(400, "invalid_code");
  }
  const user = await db.findUser(env.DB, pairing.userId);
  if (!user) throw new HttpError(400, "invalid_code");
  const token = randomToken();
  await db.createDevice(env.DB, user.id, pairing.deviceName, await sha256(token), time);
  return json({ token, steamId: user.steamId }, { status: 201 });
}

function parseSession(value: unknown, time: number): db.SyncSession {
  const item = strictObject(value, [
    "appId",
    "name",
    "startedAt",
    "endedAt",
    "source",
    "endApprox",
  ]);
  const { appId, name, startedAt, endedAt, source, endApprox } = item;
  const integer = (n: unknown, min: number, max: number): n is number =>
    Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
  if (
    !integer(appId, 1, 0xffffffff) ||
    !integer(startedAt, STEAM_LAUNCH, time + 300) ||
    !integer(endedAt, startedAt + 1, Math.min(startedAt + MAX_DURATION, time + 300)) ||
    !(name === null || (typeof name === "string" && name.length > 0 && name.length <= 200)) ||
    !(source === "history" || source === "live") ||
    typeof endApprox !== "boolean"
  ) {
    throw new HttpError(400, "invalid_session");
  }
  return { appId, name, startedAt, endedAt, source, endApprox };
}

export async function syncSessions(request: Request, env: Env) {
  const device = await requireDevice(request, env);
  const body = strictObject(await readJson(request, 100_000), ["steamId", "sessions"]);
  // Segunda trava: o lote precisa ser da mesma conta que pareou o computador.
  if (body.steamId !== device.steamId) throw new HttpError(409, "other_account");
  if (!Array.isArray(body.sessions) || body.sessions.length > MAX_SESSIONS) {
    throw new HttpError(400, "invalid_batch");
  }
  const time = now();
  const sessions = body.sessions.map((item) => parseSession(item, time));
  const changed = await db.saveSessions(env.DB, device.id, device.deviceId, sessions, time);
  return json({ received: sessions.length, changed });
}
