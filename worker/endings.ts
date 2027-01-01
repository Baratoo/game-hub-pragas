// Quais conquistas provam que a campanha terminou. A Steam não marca isso em lugar nenhum: a única
// pista é a descrição em inglês. Na dúvida, nenhuma serve, e o jogo não é dado como finalizado.

const DONE = "(?:complet|finish|beat)(?:e|ed|es|ing|en)?";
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
  /\b(?:view|watch|see)(?:ed)? the (?:final |end )?credits[.!]?$/i,
];
/** "ME1:" e "GTA Online:" falam de uma parte; "before finishing" e "bad ending", de não terminar. */
const PARTIAL =
  /^[\w' ]{2,24}:|\b(?:before|until|bad ending|tutorial|prologue|demo|chapter|episode|dlc|expansion)\b|\bon [\w' ]+ (?:island|planet|map|world|level)\b/i;

export const isEnding = (description: string) => {
  const text = description.replace(/\s+/g, " ").trim();
  return !PARTIAL.test(text) && ENDINGS.some((rule) => rule.test(text));
};
