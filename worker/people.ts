import { isAdmin } from "./auth";
import * as db from "./db/people";
import type { User } from "./db/queries";
import { HttpError, json, now, readJson, strictObject } from "./http";

const MAX_PEOPLE = 20;
const STEAM_ID = /^7656119\d{10}$/;
const PROFILE =
  /^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(profiles|id)\/([\w-]{2,64})\/?(?:\?.*)?$/i;

/** Aceita o SteamID ou o link do perfil. Só o trecho validado segue para o endereço da Steam. */
function profilePath(text: string): string | null {
  if (STEAM_ID.test(text)) return text;
  const [, kind, value = ""] = PROFILE.exec(text) ?? [];
  if (kind?.toLowerCase() === "profiles") return STEAM_ID.test(value) ? value : null;
  return kind ? `../id/${value}` : null;
}

/** Confirma na Steam que o perfil existe, para um número digitado errado não liberar um estranho. */
async function findProfile(env: Env, text: string) {
  const path = profilePath(text);
  if (!path) throw new HttpError(400, "invalid_profile");
  const url = new URL(path, env.STEAM_PROFILE_URL);
  url.searchParams.set("xml", "1");
  const body = await fetch(url, { signal: AbortSignal.timeout(5_000) })
    .then((response) => (response.ok ? response.text() : null))
    .catch(() => null);
  if (body === null) throw new HttpError(502, "steam_unavailable");
  const steamId = /<steamID64>(7656119\d{10})<\/steamID64>/.exec(body)?.[1];
  if (!steamId || (STEAM_ID.test(path) && path !== steamId)) {
    throw new HttpError(404, "profile_not_found");
  }
  const name = /<steamID><!\[CDATA\[([^\]]{1,64})\]\]><\/steamID>/.exec(body)?.[1] ?? null;
  return { steamId, name };
}

export async function handlePeople(request: Request, env: Env, user: User, steamId?: string) {
  if (!isAdmin(env, user.steamId)) throw new HttpError(403, "admin_only");
  if (request.method === "GET") return json({ people: await db.listPeople(env.DB) });
  if (request.method === "DELETE") {
    if (!(await db.removePerson(env.DB, steamId ?? ""))) throw new HttpError(404, "not_found");
    return new Response(null, { status: 204 });
  }
  const { profile } = strictObject(await readJson(request, 1_000), ["profile"]);
  if (typeof profile !== "string") throw new HttpError(400, "invalid_fields");
  const person = await findProfile(env, profile.trim());
  if (isAdmin(env, person.steamId)) throw new HttpError(409, "already_admin");
  if (!(await db.addPerson(env.DB, person, user.id, now(), MAX_PEOPLE))) {
    throw new HttpError(409, "list_full");
  }
  return json(person, { status: 201 });
}
