// Conversa com a API do Worker. Os formatos espelham worker/index.ts.

export type Device = {
  id: number;
  name: string;
  createdAt: number;
  lastSeenAt: number | null;
  /** Versão do coletor. null antes da 0.4.0, que não a informava. */
  version: string | null;
};

export type Me = {
  name: string | null;
  steamId: string;
  /** Pode liberar outras pessoas em Configurações. */
  admin?: boolean;
  summary: { sessions: number; games: number; seconds: number };
  devices: Device[];
};

export type PlaySession = {
  id: number;
  appId: number;
  name: string | null;
  imageUrl: string | null;
  startedAt: number;
  endedAt: number;
  source: "history" | "live";
  endApprox: boolean;
};

export type SessionPage = { items: PlaySession[]; next: string | null };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null = null,
  ) {
    super(`A API respondeu ${status}`);
  }
}

export async function api<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init?.method ?? "GET",
    headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    const body: { error?: unknown } | null = await response.json().catch(() => null);
    throw new ApiError(response.status, typeof body?.error === "string" ? body.error : null);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** null quando a pessoa ainda não entrou. */
export async function loadMe(): Promise<Me | null> {
  try {
    return await api<Me>("/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const loginPath = (next?: string) =>
  next ? `/api/auth/steam?next=${encodeURIComponent(next)}` : "/api/auth/steam";
