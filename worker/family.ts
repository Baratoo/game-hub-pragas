import * as db from "./db/family";
import type { User } from "./db/queries";
import { json, now } from "./http";
import { fetchProfiles, isConfigured, SteamError } from "./steam-web";

const DAY = 24 * 60 * 60;

/** Nomes e avatares, pela API oficial, uma vez por dia. Sem eles, a família continua funcionando. */
export async function refreshProfiles(env: Env, user: User) {
  if (!isConfigured(env)) return;
  const members = await db.claimProfiles(env.DB, user, now(), DAY);
  if (members.length === 0) return;
  try {
    await db.saveProfiles(env.DB, await fetchProfiles(env, members));
  } catch (error) {
    if (!(error instanceof SteamError)) throw error;
    console.warn("Perfis da família indisponíveis", error.message);
  }
}

/** O grupo formado pelos membros da família que usam o site. Vazio para quem não tem família. */
export async function getFamilyGroup(env: Env, user: User) {
  const { people, games } = await db.readGroup(env.DB, user);
  return new Response(`{"people":${people},"games":${games}}`, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function getFamily(env: Env, user: User, ctx: ExecutionContext) {
  const family = await db.readFamily(env.DB, user);
  if (!family) return json({ family: null, games: [] });
  if (family.profilesAt <= now() - DAY) ctx.waitUntil(refreshProfiles(env, user));
  const { games, name, observedAt, members } = family;
  const head = JSON.stringify({
    name,
    observedAt,
    members: members.map((member) => ({ ...member, me: member.steamId === user.steamId })),
  });
  return new Response(`{"family":${head},"games":${games}}`, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
