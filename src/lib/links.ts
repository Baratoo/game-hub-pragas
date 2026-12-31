export const DOWNLOAD = "https://github.com/Baratoo/game-hub-pragas/releases/latest";
/** Abre o jogo no aplicativo da Steam, que oferece instalar quando ele não está no computador. */
export const playUrl = (appId: number) => `steam://run/${appId}`;
export const storeUrl = (appId: number) => `https://store.steampowered.com/app/${appId}`;
