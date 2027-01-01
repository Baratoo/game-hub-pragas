// @vitest-environment node
import { expect, it } from "vitest";

import { endsCampaign, isEnding } from "../../worker/endings";

// Frases no formato usado pelos estúdios. Na dúvida, o jogo não é dado como finalizado.
it("reconhece o fim da campanha, em qualquer dificuldade ou final", () => {
  for (const text of [
    "Complete the game.",
    "Finish the game on any difficulty",
    "Complete the single player campaign on Veteran difficulty.",
    "Completed the Main Campaign on Hard difficulty or above.",
    "Complete the main storyline.",
    "Beat the game in under 10 hours",
    "Complete the game in Honour mode",
    "Achieve ending A.",
    'Achieved the "Elden Lord" ending',
    "Defeat the Final Boss",
    "Completed a New Game+ playthrough",
  ]) {
    expect(isEnding(text), text).toBe(true);
  }
});

it("não confunde partes do jogo com o jogo inteiro", () => {
  for (const text of [
    "",
    "Win a game",
    "Unlock all achievements",
    "Complete the game's tutorial",
    "Complete Campaign Mission 1",
    "Complete Chapter 3",
    "Complete the prologue",
    "Complete the story in the Frozen Wilds",
    "Completed the main story on Kronos Island.",
    "ME1: Complete the game",
    "Kill 50 enemies before finishing the game.",
    "Defeat the final boss of the arena",
    "Complete a side quest",
    "Reach the bad ending",
    "Play a complete game with Dominus or Takumi",
    "Play a complete game on 2Fort, Dustbowl, Granary, Gravel Pit, Hydro, and Well (CP).",
    // Dá para abrir os créditos no menu.
    "Watch the credits.",
  ]) {
    expect(isEnding(text), text).toBe(false);
  }
});

it("usa a lista conferida quando a descrição não diz que é o fim", () => {
  const scene = "Ended the threat of the ancient war machines.";
  expect(isEnding(scene)).toBe(false);
  expect(endsCampaign(1151640, "NEW_ACHIEVEMENT_4_19", scene)).toBe(true);
  // Vale só naquela conquista e naquele jogo; a regra do texto continua em todos.
  expect(endsCampaign(1151640, "NEW_ACHIEVEMENT_4_18", scene)).toBe(false);
  expect(endsCampaign(10, "NEW_ACHIEVEMENT_4_19", scene)).toBe(false);
  expect(endsCampaign(1151640, "X", "Complete the game.")).toBe(true);
});

it("lê o nome interno da conquista, só quando ele inteiro diz que o jogo acabou", () => {
  for (const id of [
    "FINISH_GAME",
    "ach_beatGame",
    "BeatGame",
    "ACH_COMPLETE_THE_STORY",
    "Game_Completed",
  ]) {
    expect(endsCampaign(10, id, "Clean up the scrapyard and make it out."), id).toBe(true);
  }
  for (const id of [
    "ACH_FINISH_CAMPAIGN_MELEE_ONLY",
    "ACH_STORY_COMPLETE_ARMORY",
    "BeatCampaign_Workshop",
    "COMPLETE_GAME_5",
    "ENDGAME",
  ]) {
    expect(endsCampaign(10, id, "Make it out."), id).toBe(false);
  }
  // O nome engana quando a descrição fala de uma partida ou de uma parte.
  expect(endsCampaign(10, "FINISH_GAME", "Finish a game of chess.")).toBe(false);
  expect(endsCampaign(10, "FINISH_GAME", "Complete the tutorial.")).toBe(false);
});
