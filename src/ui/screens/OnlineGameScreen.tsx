import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from '../Board';
import { t } from '../strings';
import { generateLegalMoves, parseFEN } from '../../game/board';
import { Move } from '../../game/types';
import { RoomClient, RoomView } from '../../net/online';
import { decryptMessage, encryptMessage } from '../../secret/channel';

export interface OnlineGameScreenProps {
  code: string;
  token: string;
  sub: string;
  onExit: () => void;
}

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export function OnlineGameScreen({ code, token, sub, onExit }: OnlineGameScreenProps) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<{ mine: boolean; text: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [secret, setSecret] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const clientRef = useRef<RoomClient | null>(null);
  const secretRef = useRef('');
  secretRef.current = secret;

  useEffect(() => {
    const client = new RoomClient(code, token, {
      onState: (next) => setRoom(next),
      onError: (message) => setError(message),
      onChat: async (_from, data) => {
        if (!secretRef.current) {
          setMessages((prev) => [...prev, { mine: false, text: 'رسالة مشفّرة — اكتب الكود السري عشان تفتحها' }]);
          return;
        }
        try {
          const text = await decryptMessage(fromBase64(data), secretRef.current);
          setMessages((prev) => [...prev, { mine: false, text }]);
        } catch {
          setMessages((prev) => [...prev, { mine: false, text: 'مش قادر أفتح الرسالة — الكود غلط؟' }]);
        }
      },
    });
    clientRef.current = client;
    client.connect();
    return () => client.close();
  }, [code, token]);

  const position = useMemo(() => (room ? parseFEN(room.fen) : null), [room]);
  const myColor = room?.white?.sub === sub ? 'w' : 'b';
  const opponent = myColor === 'w' ? room?.black : room?.white;
  const myTurn = !!room && room.status === 'playing' && room.turn === myColor;

  const targets = useMemo(() => {
    if (!position || selected === null) return [];
    return generateLegalMoves(position).filter((m) => m.from === selected).map((m) => m.to);
  }, [position, selected]);

  function onSquarePress(sq: number) {
    if (!position || !myTurn) return;
    if (selected !== null) {
      const moves = generateLegalMoves(position).filter((m) => m.from === selected && m.to === sq);
      if (moves.length === 1) {
        clientRef.current?.move(moves[0].from, moves[0].to, moves[0].promotion);
        setSelected(null);
        return;
      }
      if (moves.length > 1) {
        clientRef.current?.move(selected, sq, 'q');
        setSelected(null);
        return;
      }
    }
    const piece = position.board[sq];
    if (piece && piece.color === myColor) setSelected(sq === selected ? null : sq);
    else setSelected(null);
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || !secret) return;
    try {
      const cipher = toBase64(await encryptMessage(text, secret));
      if (clientRef.current?.chat(cipher)) {
        setMessages((prev) => [...prev, { mine: true, text }]);
        setDraft('');
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const statusText = !room
    ? 'بنوصّل بالغرفة…'
    : room.status === 'waiting'
      ? 'مستنيين الخصم يدخل بالكود'
      : room.status === 'finished'
        ? room.result?.winner === myColor
          ? 'كسبت!'
          : room.result?.winner
            ? 'خسرت'
            : 'تعادل'
        : room.turn === myColor
          ? 'دورك'
          : 'دور الخصم';

  return (
    <div className="screen game">
      <header className="topbar">
        <button className="btn ghost small" onClick={onExit}>{t.back}</button>
        <span className="status">{statusText}</span>
        <button className="btn ghost small" aria-label="الرسائل السرية" onClick={() => setChatOpen((v) => !v)}>✒</button>
      </header>

      <p className="hint">غرفة <span dir="ltr">{code}</span> · الخصم: {opponent?.name ?? 'لسه مجاش'}</p>

      {position && (
        <Board
          position={position}
          orientation={myColor}
          selected={selected}
          targets={targets}
          lastMove={room?.lastMove ? ({ from: room.lastMove.from, to: room.lastMove.to } as Move) : null}
          checkSquare={null}
          onSquarePress={onSquarePress}
        />
      )}

      <div className="controls">
        <button className="btn small" disabled={!room || room.status !== 'playing'} onClick={() => clientRef.current?.offerDraw()}>
          عرض تعادل
        </button>
        <button className="btn small" disabled={!room || room.status !== 'playing'} onClick={() => clientRef.current?.resign()}>
          استسلام
        </button>
      </div>

      {chatOpen && (
        <div className="moves" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2>الرسائل السرية</h2>
          <label className="field">
            <span>الكود السري (متفقين عليه بره)</span>
            <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="••••" />
          </label>
          <div style={{ maxHeight: 140, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {messages.map((m, i) => (
              <p key={i} style={{ margin: 0, fontSize: 14, opacity: m.mine ? 0.85 : 1 }}>
                {m.mine ? 'أنا: ' : 'الخصم: '}{m.text}
              </p>
            ))}
          </div>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder="اكتب رسالتك…" />
          <button className="btn small" onClick={sendMessage} disabled={!secret}>ابعت مشفّرة</button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}
