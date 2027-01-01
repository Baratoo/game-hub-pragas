import { requireDevice } from "./auth";
import { listRemovedIds } from "./db/games";
import * as db from "./db/local";
import * as family from "./db/family";
import type { User } from "./db/queries";
import { refreshProfiles } from "./family";
import { HttpError, json, now, readJson, strictObject } from "./http";
import { readSyncStatus } from "./library";

const STEAM_LAUNCH = 1_063_324_800; // 12/09/2003
/** Tipo da loja para programas, como o Wallpaper Engine. */
const PROGRAM = 6;
/** A Steam não o marca como programa, mas é o cliente do Remote Play. */
const REMOTE_PLAY = 202355;
const MAX_ITEMS = 5_000;
const MAX_BYTES = 600_000;

const integer = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

const isSteamId = (value: unknown) => typeof value === "string" && /^7656\d{13}$/.test(value);

/** Lê uma lista recusando campos a mais e valores impossíveis. */
function parser(time: number) {
  const check = <T>(ok: boolean, item: unknown) => {
    if (!ok) throw new HttpError(400, "invalid_item");
    return item as T;
  };
  const isApp = (value: unknown) => integer(value, 1, 0x7fffffff);
  const isTime = (value: unknown) => integer(value, STEAM_LAUNCH, time + 300);
  const isTimeOrNull = (value: unknown) => value === null || isTime(value);

  return {
    installed(value: unknown) {
      const item = strictObject(value, ["appId", "name", "sizeBytes", "updatedAt", "license"]);
      const { name, license } = item;
      return check<db.InstalledGame>(
        isApp(item.appId) &&
          (name === null || (typeof name === "string" && name.length > 0 && name.length <= 200)) &&
          integer(item.sizeBytes, 0, Number.MAX_SAFE_INTEGER) &&
          isTimeOrNull(item.updatedAt) &&
          (license === null || license === "own" || license === "family"),
        item,
      );
    },
    totals(value: unknown) {
      const item = strictObject(value, ["appId", "minutes", "lastPlayedAt"]);
      return check<db.GameTotal>(
        isApp(item.appId) &&
          (item.minutes === null || integer(item.minutes, 0, 20_000_000)) &&
          isTimeOrNull(item.lastPlayedAt),
        item,
      );
    },
    family(value: unknown) {
      const item = strictObject(value, ["appId", "firstUsedAt", "lastUsedAt"]);
      return check<db.FamilyGame>(
        isApp(item.appId) &&
          isTime(item.firstUsedAt) &&
          isTime(item.lastUsedAt) &&
          (item.firstUsedAt as number) <= (item.lastUsedAt as number),
        item,
      );
    },
    events(value: unknown) {
      const item = strictObject(value, ["appId", "kind", "at"]);
      return check<db.InstallEvent>(
        isApp(item.appId) &&
          (item.kind === "installed" || item.kind === "uninstalled") &&
          isTime(item.at),
        item,
      );
    },
    steamFamily(value: unknown) {
      const item = strictObject(value, ["id", "name", "observedAt", "members"]);
      const members = Array.isArray(item.members) ? item.members : [];
      return check<family.FamilyGroup>(
        typeof item.id === "string" &&
          /^[1-9]\d{0,19}$/.test(item.id) &&
          typeof item.name === "string" &&
          item.name.length <= 200 &&
          isTime(item.observedAt) &&
          members.length > 0 &&
          members.length <= 20 &&
          members.every((entry) => {
            const member = strictObject(entry, ["steamId", "joinedAt"]);
            return isSteamId(member.steamId) && isTimeOrNull(member.joinedAt);
          }),
        item,
      );
    },
    steamFamilyApps(value: unknown) {
      const item = strictObject(value, ["appId", "name", "capsule", "owners", "excluded"]);
      return check<family.FamilyApp>(
        isApp(item.appId) &&
          typeof item.name === "string" &&
          item.name.length > 0 &&
          item.name.length <= 200 &&
          (item.capsule === null ||
            (typeof item.capsule === "string" &&
              /^([0-9a-f]{40}\/)?[\w-]{1,80}\.(jpg|png)$/.test(item.capsule))) &&
          integer(item.excluded, 0, 1000) &&
          Array.isArray(item.owners) &&
          item.owners.length > 0 &&
          item.owners.length <= 20 &&
          item.owners.every(isSteamId),
        item,
      );
    },
    workshop(value: unknown) {
      const item = strictObject(value, ["itemId", "updatedAt", "subscribed"]);
      return check<db.WorkshopItem>(
        typeof item.itemId === "string" &&
          /^[1-9]\d{0,19}$/.test(item.itemId) &&
          isTimeOrNull(item.updatedAt) &&
          typeof item.subscribed === "boolean",
        item,
      );
    },
  };
}

/**
 * Recebe uma parte por vez, sempre completa. Reenviar a mesma parte não muda nada, por isso
 * o coletor pode repetir depois de uma falha. "appId" só vale para a Oficina, dividida por jogo.
 */
export async function syncLocal(request: Request, env: Env, ctx: ExecutionContext) {
  const device = await requireDevice(request, env);
  const body = strictObject(await readJson(request, MAX_BYTES), [
    "steamId",
    "computer",
    "part",
    "appId",
    "items",
  ]);
  if (body.steamId !== device.steamId) throw new HttpError(409, "other_account");
  const { computer, part, appId, items } = body;
  if (
    typeof computer !== "string" ||
    !/^[0-9a-f]{32}$/.test(computer) ||
    !Array.isArray(items) ||
    items.length > MAX_ITEMS ||
    (part === "workshop" ? !integer(appId, 1, 0x7fffffff) : appId !== null)
  ) {
    throw new HttpError(400, "invalid_fields");
  }

  const time = now();
  const parse = parser(time);
  const owner = { userId: device.id, deviceId: device.deviceId, version: device.version };
  let save: () => Promise<void>;
  if (part === "installed") {
    const list = items.map(parse.installed);
    save = () => db.replaceInstalled(env.DB, owner, list);
  } else if (part === "totals") {
    const list = items.map(parse.totals);
    save = () => db.saveLocalTotals(env.DB, owner, list, time);
  } else if (part === "family") {
    const list = items.map(parse.family);
    save = () => db.saveFamilyGames(env.DB, owner, list);
  } else if (part === "events") {
    const list = items.map(parse.events);
    save = () => db.saveInstallEvents(env.DB, owner, list);
  } else if (part === "steamFamily") {
    const group = items.map(parse.steamFamily)[0];
    // Sem a própria pessoa entre os membros, os dados não são da família dela.
    if (group && !group.members.some((member) => member.steamId === device.steamId)) {
      throw new HttpError(400, "not_member");
    }
    save = async () => {
      if (!group) return family.leaveFamily(env.DB, device);
      await family.saveGroup(env.DB, device, group);
      ctx.waitUntil(refreshProfiles(env, device));
    };
  } else if (part === "steamFamilyApps") {
    const list = items.map(parse.steamFamilyApps);
    save = async () => {
      if (!(await family.saveApps(env.DB, device, list))) throw new HttpError(400, "not_member");
    };
  } else if (part === "steamFamilyPlaytime") {
    const list = items.map(parse.totals);
    save = () => family.savePlaytime(env.DB, device, list);
  } else if (part === "workshop") {
    const list = items.map(parse.workshop);
    save = () => db.replaceWorkshop(env.DB, owner, appId as number, list);
  } else {
    throw new HttpError(400, "invalid_part");
  }
  await db.touchComputer(env.DB, owner, computer, time);
  await save();
  return json({ received: items.length });
}

/**
 * Fim da campanha, provado pelas conquistas. "counts" diz se ele vale como estado do jogo: a escolha
 * da pessoa vem sempre antes, menos quando ela é anterior a ter terminado.
 */
function campaignOf({ campaignEndedAt, chosenAt, status }: db.LocalGameRow) {
  if (campaignEndedAt === null) return null;
  const outdated =
    status !== "finished" && status !== "dropped" && campaignEndedAt > (chosenAt ?? 0);
  return { at: campaignEndedAt || null, counts: status === null || outdated };
}

export async function getLocal(env: Env, user: User) {
  const [{ games, installed, workshop, events }, removed, sync] = await Promise.all([
    db.listLocalGames(env.DB, user.id),
    listRemovedIds(env.DB, user.id),
    readSyncStatus(env, user),
  ]);
  const mods = new Map(workshop.map(({ appId, ...counts }) => [appId, counts]));
  const places = Map.groupBy(installed, (row) => row.appId);
  return json({
    games: games.map((game) => ({
      appId: game.appId,
      name: game.name,
      imageUrl: game.imageUrl,
      capsuleUrl: game.capsuleUrl,
      /** null enquanto a biblioteca da conta nunca foi lida: ainda não dá para dizer. */
      owned: sync.syncedAt === null ? null : game.owned === 1,
      /** Quando o site viu o jogo na conta pela primeira vez. A Steam não informa a data da compra. */
      addedAt: game.addedAt,
      program: game.kind === PROGRAM || game.appId === REMOTE_PLAY,
      tags: game.tags ? (JSON.parse(game.tags) as number[]) : [],
      achievements: game.total === null ? null : { unlocked: game.unlocked, total: game.total },
      steamApi:
        game.apiObservedAt === null
          ? null
          : {
              minutes: game.apiMinutes,
              recentMinutes: game.apiRecentMinutes,
              lastPlayedAt: game.apiLastPlayedAt,
            },
      steamLocal:
        game.steamObservedAt === null
          ? null
          : {
              minutes: game.steamMinutes,
              lastPlayedAt: game.steamLastPlayedAt,
              observedAt: game.steamObservedAt,
            },
      collector:
        game.sessions === null
          ? null
          : { sessions: game.sessions, seconds: game.seconds, lastPlayedAt: game.sessionLastAt },
      family:
        game.familyLastAt === null
          ? null
          : { firstUsedAt: game.familyFirstAt, lastUsedAt: game.familyLastAt },
      installed: (places.get(game.appId) ?? []).map(({ computer, sizeBytes, license }) => ({
        computer,
        sizeBytes,
        license,
      })),
      workshop: mods.get(game.appId) ?? null,
      favorite: game.favorite === 1,
      status: game.status,
      campaignEnd: campaignOf(game),
      /** Alguma conquista do jogo prova o fim da campanha? null enquanto não se sabe. */
      hasEnding: game.hasEnding === null ? null : game.hasEnding === 1,
    })),
    events,
    /** Jogos que a pessoa tirou da biblioteca: a aba Loja não os sugere de novo. */
    removed,
    sync,
  });
}
