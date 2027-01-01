// @vitest-environment node
import { expect, it } from "vitest";

import { isEnding } from "../../worker/endings";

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
    "View the final credits.",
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
  ]) {
    expect(isEnding(text), text).toBe(false);
  }
});
