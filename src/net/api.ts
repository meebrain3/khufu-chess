export const apiBaseUrl = process.env.KHUFU_API_URL ?? 'https://khufu-api.meebrain3.workers.dev';

export interface RegisterResult {
  playerId: string;
  schemaName: string;
  rating: number;
}

async function request<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...rest,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text.slice(0, 200)}`);
  }
  return (await response.json()) as T;
}

/** Creates the player's Neon schema on first sign-in and returns its identity. */
export function registerPlayer(idToken: string): Promise<RegisterResult> {
  return request<RegisterResult>('/api/players/register', {
    method: 'POST',
    token: idToken,
    body: JSON.stringify({}),
  });
}

export interface MatchSummary {
  matchId: string;
  roomCode: string;
  white: string;
  black: string | null;
  status: string;
  fen: string;
}

export function createMatch(idToken: string, color: 'w' | 'b' = 'w'): Promise<MatchSummary> {
  return request<MatchSummary>('/api/matches', {
    method: 'POST',
    token: idToken,
    body: JSON.stringify({ color }),
  });
}

export function joinMatch(idToken: string, roomCode: string): Promise<MatchSummary> {
  return request<MatchSummary>(`/api/matches/${roomCode}/join`, { method: 'POST', token: idToken });
}

export function matchSocketUrl(roomCode: string, idToken: string): string {
  const base = apiBaseUrl.replace(/^http/, 'ws');
  return `${base}/api/matches/${roomCode}/socket?token=${encodeURIComponent(idToken)}`;
}
