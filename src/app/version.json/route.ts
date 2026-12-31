import { SITE_VERSION } from "@/lib/version";

// Vira um arquivo no build. Uma aba aberta compara com a versão que ela carregou.
export const dynamic = "force-static";

export const GET = () => Response.json({ site: SITE_VERSION });
