import { expect, it } from "vitest";

import { pickTrailers } from "../../worker/trailers";

const BASE = "https://video.akamai.steamstatic.com/store_trailers/";
const video = (id: string, trailer_name: string, trailer_category = 0) => ({
  trailer_name,
  trailer_category,
  microtrailer: [
    { filename: `${id}/microtrailer.webm`, type: "video/webm" },
    { filename: `${id}/microtrailer.mp4`, type: "video/mp4" },
  ],
});
/** Ordem em que o navegador vai tentar os vídeos. */
const order = (...args: Parameters<typeof pickTrailers>) => [
  ...new Set(pickTrailers(...args).map(({ url }) => url.slice(BASE.length).split("/")[0])),
];

it("acha os três trailers de um jogo sem destaques, como o Far Cry 3", () => {
  const trailers = {
    other_trailers: [
      video("9966", "Far Cry 3 Revealed Trailer"),
      video("9666", "Far Cry 3 Heart of Insanity Trailer"),
      video("9667", "Far Cry 3 Meet Vaas & Buck Trailer"),
    ],
  };
  expect(order("Far Cry 3", trailers)).toEqual(["9966", "9666", "9667"]);
  expect(pickTrailers("Far Cry 3", trailers)[0]).toEqual({
    type: "video/webm",
    url: `${BASE}9966/microtrailer.webm`,
  });
  // A posição não decide: o mesmo vídeo vence no fim da lista.
  trailers.other_trailers.reverse();
  expect(order("Far Cry 3", trailers)[0]).toBe("9966");
});

it("prefere o trailer de lançamento, em qualquer posição e escrito de qualquer jeito", () => {
  const extras = [
    video("premios", "Jogo - Accolades Trailer"),
    video("temporada", "Jogo Season 5 Launch Trailer"),
    video("previa", "Jogo | Gameplay Trailer"),
  ];
  for (const name of ["Jogo - Launch Trailer", "08_JOGO_LaunchPV_Multi_BR", "OUT NOW Trailer"]) {
    const launch = video("lancamento", name);
    expect(order("Jogo", { highlights: [...extras, launch] })[0]).toBe("lancamento");
    expect(order("Jogo", { highlights: extras.slice(0, 2), other_trailers: [launch] })[0]).toBe(
      "lancamento",
    );
  }
});

it("não confunde o nome do jogo com o tipo do vídeo", () => {
  const highlights = [video("dlc", "Launch Day DLC Trailer"), video("jogo", "Launch Day Trailer")];
  expect(order("Launch Day", { highlights })[0]).toBe("jogo");
});

it("sem um título claro, segue os destaques e depois a ordem da loja", () => {
  const trailers = {
    highlights: [video("a", "正式PV"), video("b", "#5")],
    other_trailers: [video("c", "Vaporizer")],
  };
  expect(order("Jogo", trailers)).toEqual(["a", "b", "c"]);
});

it("usa vídeos secundários antes de dizer que não há trailer", () => {
  expect(order("Jogo", { other_trailers: [video("diario", "Dev Diary", 6)] })).toEqual(["diario"]);
  const broken = { trailer_name: "Launch Trailer", microtrailer: [{ filename: "x.webm?y" }] };
  expect(order("Jogo", { highlights: [broken, {}, video("bom", "Update")] })).toEqual(["bom"]);
  expect(pickTrailers("Jogo", { highlights: [broken] })).toEqual([]);
  expect(pickTrailers("Jogo", {})).toEqual([]);
  expect(pickTrailers("Jogo", undefined)).toEqual([]);
});
