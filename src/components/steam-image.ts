/** Servidor de imagens da Steam. Guarda tudo em cache por anos: o endereço muda quando a imagem muda. */
export const STEAM_IMAGES = "https://shared.akamai.steamstatic.com";

/** Endereço antigo da Steam: ainda guarda as imagens de jogos que saíram da loja. */
export const directImage = (appId: number, file: string) =>
  `${STEAM_IMAGES}/store_item_assets/steam/apps/${appId}/${file}`;

/** Banner no endereço antigo, conhecido sem perguntar à loja. Jogos novos não o têm. */
export const heroImage = (appId: number) => directImage(appId, "library_hero.jpg");

/** Versão de 292x136 da capa horizontal, com metade do tamanho. Falta em poucos jogos. */
export const smallHeader = (url: string | null) =>
  url && /\/header\.jpg(\?|$)/.test(url) ? url.replace("/header.jpg", "/header_292x136.jpg") : null;
