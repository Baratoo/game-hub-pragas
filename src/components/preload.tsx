import { preconnect, preload } from "react-dom";

import { STEAM_IMAGES } from "./steam-image";

/**
 * Adianta, já no HTML, o que a página vai pedir: a conexão com as imagens e as respostas da API.
 * Sem isto, cada pedido só começa depois do anterior: programa, conta, jogos e por fim as capas.
 */
export function Preload({ paths }: { paths: string[] }) {
  preconnect(STEAM_IMAGES);
  for (const path of paths) preload(`/api${path}`, { as: "fetch", crossOrigin: "anonymous" });
  return null;
}
