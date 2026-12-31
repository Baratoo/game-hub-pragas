type Params = { get(name: string): string | null };

/** Lê o pedido do coletor. O código só pode voltar para este mesmo computador. */
export function readRequest(params: Params) {
  const port = params.get("porta") ?? "";
  const challenge = params.get("desafio") ?? "";
  const state = params.get("estado") ?? "";
  const token = /^[\w-]{43}$/;
  if (!/^\d{4,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) return null;
  if (!token.test(challenge) || !token.test(state)) return null;
  return {
    challenge,
    path: `/conectar?porta=${port}&desafio=${challenge}&estado=${state}`,
    returnUrl: (code: string) =>
      `http://127.0.0.1:${port}/?codigo=${encodeURIComponent(code)}&estado=${state}`,
  };
}
