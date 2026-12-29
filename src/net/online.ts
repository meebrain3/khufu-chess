// طبقة الأونلاين: عميل REST للـWorker + عميل WebSocket لغرفة Durable Object.
// كل النقلات بتتحقق على السيرفر بنفس محرك الشطرنج اللي في التطبيق.

export const DEFAULT_API_BASE = 'https://khufu-chess-api.meebrain3.workers.dev';

export function apiBase(): string {
  const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
  return env.VITE_API_BASE ?? DEFAULT_API_BASE;
}

export interface PlayerSlot {
  sub: string;
  name: string | null;
}

export interface RoomView {
  code: string;
  matchId: string;
  fen: string;
  turn: 'w' | 'b';
  movesSan: string[];
  white: PlayerSlot | null;
  black: PlayerSlot | null;
  status: 'waiting' | 'playing' | 'finished';
  result: { winner: 'w' | 'b' | null; reason: string } | null;
  drawOfferBy: 'w' | 'b' | null;
  lastMove: { from: number; to: number } | null;
  moves?: { from: number; to: number; promotion?: string | null }[];
}

export interface PlayerProfile {
  playerId: string;
  schemaName: string;
  rating: number;
  name: string | null;
}

async function request<T>(path: string, token: string | null, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${apiBase()}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { error: text };
  }
  if (!response.ok) {
    const message = (body as { error?: string } | null)?.error ?? `HTTP ${response.status}`;
    throw new Error(message);
  }
  return body as T;
}

/** أول دخول: بينشئ سكيما اللاعب في نيون ويرجّع ملفه. */
export function registerPlayer(token: string): Promise<PlayerProfile> {
  return request<PlayerProfile>('/api/players/register', token, { method: 'POST', body: '{}' });
}

export function myProfile(token: string): Promise<{ player: PlayerProfile; history: unknown[] }> {
  return request('/api/players/me', token);
}

export function createMatch(token: string): Promise<{ matchId: string; roomCode: string; status: string }> {
  return request('/api/matches', token, { method: 'POST', body: JSON.stringify({}) });
}

export function joinMatch(token: string, code: string): Promise<{ roomCode: string; matchId: string; state: { room: RoomView | null } }> {
  return request(`/api/matches/${code}/join`, token, { method: 'POST', body: '{}' });
}

export function roomState(code: string): Promise<{ room: RoomView | null }> {
  return request(`/api/matches/${code}`, null);
}

export interface RoomHandlers {
  onState: (room: RoomView) => void;
  onError?: (message: string, clientMoveId?: string) => void;
  onOpen?: () => void;
  onClose?: (code: number) => void;
  /** رسالة مشفّرة جاية من الخصم — التطبيق هو اللي بيفكّها بالكود السري. */
  onChat?: (from: string, data: string) => void;
}

/** عميل غرفة واحدة: بيبعت النقلات ويستقبل الحالة الرسمية من السيرفر. */
export class RoomClient {
  private socket: WebSocket | null = null;
  private closed = false;

  constructor(
    private readonly code: string,
    private readonly tokenProvider: () => Promise<string>,
    private readonly handlers: RoomHandlers,
  ) {}

  connect(): void {
    void this.open();
  }

  private async open(): Promise<void> {
    let token = '';
    try {
      token = await this.tokenProvider();
    } catch {
      token = '';
    }
    if (this.closed) return;
    const url = new URL(`${apiBase()}/api/matches/${this.code}/socket`);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.searchParams.set('token', token);
    const socket = new WebSocket(url.toString());
    this.socket = socket;

    socket.onopen = () => this.handlers.onOpen?.();
    socket.onclose = (event) => {
      this.handlers.onClose?.(event.code);
      if (!this.closed && event.code !== 1000) {
        // محاولة إعادة اتصال واحدة بعد ثانية
        window.setTimeout(() => {
          if (!this.closed) this.connect();
        }, 1200);
      }
    };
    socket.onerror = () => this.handlers.onError?.('اتصال الغرفة اتقطع');
    socket.onmessage = (event) => {
      let payload: { type?: string; room?: RoomView; message?: string; clientMoveId?: string; from?: string; data?: string };
      try {
        payload = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (payload.type === 'state' && payload.room) this.handlers.onState(payload.room);
      else if (payload.type === 'chat') this.handlers.onChat?.(String(payload.from ?? ''), String(payload.data ?? ''));
      else if (payload.type === 'error') this.handlers.onError?.(payload.message ?? 'خطأ', payload.clientMoveId);
    };
  }

  private send(payload: Record<string, unknown>): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      this.handlers.onError?.('مش متصل بالغرفة');
      return false;
    }
    this.socket.send(JSON.stringify(payload));
    return true;
  }

  move(from: number, to: number, promotion?: string): boolean {
    return this.send({ type: 'move', from, to, promotion, clientMoveId: crypto.randomUUID() });
  }

  /** يبعت حمولة مشفّرة (ناتج encryptMessage) للخصم — السيرفر مش بيفكّها. */
  chat(cipher: string): boolean {
    return this.send({ type: 'chat', data: cipher });
  }

  resign(): boolean {
    return this.send({ type: 'resign' });
  }

  offerDraw(): boolean {
    return this.send({ type: 'draw-offer' });
  }

  /** جولة جديدة في نفس الغرفة بعد ما المباراة تخلص. */
  rematch(): boolean {
    return this.send({ type: 'rematch' });
  }

  answerDraw(accept: boolean): boolean {
    return this.send({ type: 'draw-answer', accept });
  }

  close(): void {
    this.closed = true;
    this.socket?.close(1000, 'bye');
    this.socket = null;
  }
}
