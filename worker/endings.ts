// Quais conquistas provam que a campanha terminou. A Steam não marca isso em lugar nenhum: a única
// pista é a descrição em inglês. Na dúvida, nenhuma serve, e o jogo não é dado como finalizado.
// Quando a descrição conta a cena em vez de dizer que é o fim, vale a lista conferida, abaixo.

/** "Play a complete game" é uma partida inteira, e não o jogo. */
const DONE = "(?<!\\b(?:an?|one|each|every|another) )(?:complet|finish|beat)(?:e|ed|es|ing|en)?";
const WHOLE = "(?:the |single[- ]player |main |base |full |entire |whole )*";
const STORY = "(?:game|campaign|story ?line|story(?: mode)?)";
/** Depois do nome só pode vir o modo como terminou. "The campaign's...", "campaign mission 1" não. */
const HOW =
  "(?=\\s*(?:$|[.,;!()]|\\b(?:on|with|without|using|under|within|and|once|twice|as|by|only|while|at|for|solo)\\b" +
  // "In the Frozen Wilds" é uma expansão; "in under 10 hours" e "in Hard mode" são o jogo inteiro.
  "|in (?:co-?op|less|under|one|a|any|\\d)\\b|in [\\w' ]{1,20}(?:mode|difficulty)\\b))";

const ENDINGS = [
  new RegExp(`\\b${DONE} ${WHOLE}${STORY}${HOW}`, "i"),
  new RegExp(`\\b${DONE} the (?:main quest|final mission)(?= in the story|[.!]?$)`, "i"),
  /\b(?:complet|finish)\w* an? new game ?(?:\+|plus)/i,
  /\bplay the game from start to finish\b/i,
  /\bdefeat(?:ed)? the final boss[.!]?$/i,
  /\b(?:reach|get|got|achieve|attain|obtain|view|watch|witness|see|saw|unlock|discover)(?:d|ed|es|s)?\b[^.]{0,60}\bending\b(?! of\b)/i,
];
/** "ME1:" e "GTA Online:" falam de uma parte; "before finishing" e "bad ending", de não terminar. */
const PARTIAL =
  /^[\w' ]{2,24}:|\b(?:before|until|bad ending|tutorial|prologue|demo|chapter|episode|dlc|expansion)\b|\bon [\w' ]+ (?:island|planet|map|world|level)\b/i;

/**
 * Conquistas da última missão ou do último chefe da história, conferidas uma a uma (D-038). Só entra
 * jogo em que a conquista não pode sair antes do fim. O número é o do jogo na Steam.
 */
const CHECKED: Record<number, readonly string[]> = {
  620: ["ACH.SHOOT_THE_MOON"], // Portal 2: "That just happened"
  91310: ["ACH_27"], // Dead Island: "Complete act 4", o último
  211820: ["destroyruin"], // Starbound: "Defeat the Ruin"
  298110: ["FarCry4_Ach_8"], // Far Cry 4: "Decide Pagan Min's fate"
  356190: ["ShadowWarComplete"], // Shadow of War: "Complete the Shadow Wars"
  361420: ["BeatGame"], // ASTRONEER: "Pass through the Gateway Portal"
  812140: ["010"], // Assassin's Creed Odyssey: "Complete Episode 9 + Epilogue"
  976310: ["trophy-ID013"], // Mortal Kombat 11: "Komplete Story Mode"
  990080: ["PFA_13"], // Hogwarts Legacy: "Defeat Ranrok"
  1151640: ["NEW_ACHIEVEMENT_4_19"], // Horizon Zero Dawn: "Ended the threat of the ancient war machines"
  1174180: ["Achievement10"], // Red Dead Redemption 2: "Complete the Epilogue"
  1259420: ["DG1_ACH_11", "DG1_ACH_45", "DG1_ACH_57", "DG1_ACH_58", "DG1_ACH_65"], // Days Gone: "Complete the story of Days Gone"
  1313140: ["KILL_BOSS_5"], // Cult of the Lamb: "Defeat the One Who Waits"
  1593500: ["ACHIEVEMENT_11"], // God of War: "Spread the ashes"
  1623730: ["Pal_Achievement_75"], // Palworld: "Defeated Astralym"
  1817070: ["endgame"], // Spider-Man Remastered: "Complete Act 3", o último
  1817190: ["ultimatesacrifice"], // Spider-Man: Miles Morales: "Save Harlem"
  1903340: ["THE_END"], // Clair Obscur: Expedition 33: "Reach the end"
  2215430: ["_autoGenTrophy_0012"], // Ghost of Tsushima: "Leave the past behind"
  2322010: ["NEW_ACHIEVEMENT_2_1"], // God of War Ragnarök: "Battle the All-Father"
  2420110: ["Trophy014"], // Horizon Forbidden West: "Put an end to the Zenith threat"
  2807960: ["ACHIEVEMENT06"], // Battlefield 6: "Complete the Battlefield 6 Campaign"
  3321460: ["ExpertStoryteller"], // Crimson Desert: "Complete all main quests"
  3768760: ["KNT_Achievement_18"], // 007 First Light: "Defend MI6", no capítulo final
};

/**
 * Nome interno que o estúdio deu à conquista, sem separadores: "FINISH_GAME", "ach_beatGame". Vale só
 * o nome inteiro: "FINISH_GAME_MELEE_ONLY" e "STORY_COMPLETE_ARMORY" falam de outra coisa.
 */
const NAMED =
  /^(?:new)?(?:ach|achievement)?(?:(?:finish|beat|complete)(?:ed)?(?:the)?(?:main)?(?:game|story|campaign)|(?:game|story|campaign)(?:finish|finished|beaten|beat|complete|completed))$/;
/** "Finish a campaign": uma entre várias, e não o jogo. */
const ONE_OF_MANY =
  /\b(?:an?|one|any|each|every) (?:[\w-]+ )?(?:game|match|round|campaign|story|level)\b/i;

const isNamed = (id: string, description: string) =>
  NAMED.test(id.toLowerCase().replace(/[^a-z0-9]/g, "")) &&
  !PARTIAL.test(description) &&
  !ONE_OF_MANY.test(description);

/** A conquista encerra a campanha deste jogo? */
export const endsCampaign = (appId: number, id: string, description: string) =>
  isEnding(description) || isNamed(id, description) || (CHECKED[appId]?.includes(id) ?? false);

export const isEnding = (description: string) => {
  const text = description.replace(/\s+/g, " ").trim();
  return !PARTIAL.test(text) && ENDINGS.some((rule) => rule.test(text));
};
