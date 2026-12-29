import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Board } from '../Board';
import { t } from '../strings';
import { generateLegalMoves, makeMove, parseFEN } from '../../game/board';
import { Move, START_FEN } from '../../game/types';
import { RoomClient, RoomView, roomState } from '../../net/online';
import { forceFreshToken, freshToken } from '../../auth/google';
import { decryptMessage, encryptMessage } from '../../secret/channel';
import { decodeLetters, numberToLetter, orderedMoves } from '../../secret/channel';

interface ChatMessage {
  mine: boolean;
  cipher?: string;
  text?: string;
}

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

function squareName(index: number): string {
  const file = 'abcdefgh'[index % 8] ?? '?';
  const rank = 8 - Math.floor(index / 8);
  return `${file}${rank}`;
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
  const [readOut, setReadOut] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lockedCount, setLockedCount] = useState(0);
  const [draft, setDraft] = useState('');
  const [secret, setSecret] = useState('');
  const [panel, setPanel] = useState<'none' | 'chat' | 'secret'>('none');
  const [secretCode, setSecretCode] = useState('');
  const [secretError, setSecretError] = useState('');
  const [secretBusy, setSecretBusy] = useState(false);
  const clientRef = useRef<RoomClient | null>(null);
  const sentAtFenRef = useRef<string>('');
  const secretRef = useRef('');
  secretRef.current = secret;

  useEffect(() => {
    const client = new RoomClient(code, async () => {
      try {
        return await freshToken();
      } catch {
        return token;
      }
    }, {
      onState: (next) => setRoom(next),
      onError: (message) => setError(message),
      onClose: (closeCode) => {
        if (closeCode !== 1000) {
          // السوكيت بيقفل لما توكن جوجل يخلص — بنجدد ونرجع نتصل.
          void forceFreshToken().catch(() => undefined);
        }
      },
      onChat: async (_from, data) => {
        const cipher = data;
        let text: string | undefined;
        if (secretRef.current) {
          try {
            text = await decryptMessage(fromBase64(cipher), secretRef.current);
          } catch {
            text = undefined;
          }
        }
        setMessages((prev) => [...prev, { mine: false, cipher, text }]);
      },
    });
    clientRef.current = client;
    client.connect();
    return () => client.close();
  }, [code, token]);

  // أول ما اللاعب يكتب الكود السري، بنحاول نفتح كل الرسائل المقفولة تلقائيًا.
  useEffect(() => {
    const code = secret.trim();
    if (!code) {
      setLockedCount(0);
      return;
    }
    let alive = true;
    (async () => {
      const opened = new Map<string, string>();
      let failed = 0;
      for (const m of messages) {
        if (m.mine || m.text || !m.cipher) continue;
        try {
          opened.set(m.cipher, await decryptMessage(fromBase64(m.cipher), code));
        } catch {
          failed += 1;
        }
      }
      if (!alive) return;
      setLockedCount(failed);
      if (opened.size) {
        setMessages((prev) => prev.map((m) => (m.cipher && opened.has(m.cipher) ? { ...m, text: opened.get(m.cipher) } : m)));
      }
    })();
    return () => {
      alive = false;
    };
  }, [secret, messages]);

  // آخر رسالة جاية من الخصم بعد ما الكود يفتحها.
  const incomingSecret = useMemo(() => {
    const opened = messages.filter((m) => !m.mine && m.text);
    return opened.length ? opened[opened.length - 1].text ?? '' : '';
  }, [messages]);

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
    if (!text) return;
    if (!secret.trim()) {
      setError('اكتب كود التشفير الأول عشان الرسالة تتشفّر قبل ما تتبعت');
      return;
    }
    setError('');
    try {
      const cipher = toBase64(await encryptMessage(text, secret.trim()));
      if (clientRef.current?.chat(cipher)) {
        setMessages((prev) => [...prev, { mine: true, cipher, text }]);
        setDraft('');
      } else {
        setError('مش قادر أبعت دلوقتي — جرّب تاني');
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

  // حروف رسالتي: كل نقلة أنا لعبتها -> رقمها في الترتيب -> حرفها.
  const myLetters = useMemo(() => {
    const moves = room?.moves ?? [];
    if (!moves.length) return [] as string[];
    return decodeLetters(moves, START_FEN, myColor).numbers.map(numberToLetter);
  }, [room?.moves, myColor]);

  // حركة الملك (مربع واحد ورجوع) = فك الرسالة.
  const kingRoundTrip = useMemo(() => {
    const moves = room?.moves ?? [];
    if (moves.length < 3) return false;
    let pos = parseFEN(START_FEN);
    const mine: { move: { from: number; to: number }; piece: string | null }[] = [];
    for (const mv of moves) {
      if (pos.turn === myColor) mine.push({ move: mv, piece: pos.board[mv.from]?.type ?? null });
      pos = makeMove(pos, mv as never);
    }
    if (mine.length < 2) return false;
    const a = mine[mine.length - 2];
    const b = mine[mine.length - 1];
    return a.piece === 'k' && b.piece === 'k' && a.move.from === b.move.to && a.move.to === b.move.from;
  }, [room?.moves, myColor]);

  useEffect(() => {
    if (!kingRoundTrip) return;
    setReadOut(myLetters.length ? myLetters.join(' ') : 'مفيش حروف لسه');
  }, [kingRoundTrip, myLetters]);

  // حروف رسالة الخصم: من نفس قائمة النقلات اللي جاية من السيرفر.
  const theirLetters = useMemo(() => {
    const moves = room?.moves ?? [];
    if (!moves.length) return [] as string[];
    return decodeLetters(moves, START_FEN, myColor === 'w' ? 'b' : 'w').numbers.map(numberToLetter);
  }, [room?.moves, myColor]);

  return (
    <div className="screen game">
      <header className="topbar">
        <button className="btn ghost small" onClick={onExit}>{t.back}</button>
        <span className="status">{statusText}</span>
        <span className="status" />
      </header>

      <div className="actions" style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <button
          className={`btn small${panel === 'chat' ? ' primary' : ''}`}
          onClick={() => setPanel((p) => (p === 'chat' ? 'none' : 'chat'))}
        >
          الشات
        </button>
        <button
          className={`btn small${panel === 'secret' ? ' primary' : ''}`}
          onClick={() => setPanel((p) => (p === 'secret' ? 'none' : 'secret'))}
        >
          إرسال النقلات
        </button>
      </div>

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

      {panel === 'chat' && (
        <div className="chat">
          <div className="chat-head">
            <span>الشات</span>
            <span className="chat-lock-note">{secret.trim() ? 'مشفّر بكودكم' : 'الرسائل مقفولة لحد ما تكتب الكود'}</span>
          </div>
          <label className="field">
            <span>كود التشفير (متفقين عليه بره اللعبة)</span>
            <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="••••" dir="ltr" />
          </label>
          {!!lockedCount && secret.trim() && <p className="hint">الكود ده مش بيفتح {lockedCount} رسالة — اتأكد إنه نفس كود خصمك.</p>}
          <div className="chat-list">
            {messages.length === 0 && <p className="hint">لسه مفيش رسائل.</p>}
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.mine ? 'mine' : 'theirs'}${m.text ? '' : ' locked'}`}>
                {m.text ? m.text : (
                  <span className="locked-line">
                    <span aria-hidden="true">🔒</span> رسالة مقفولة
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="chat-send">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={1}
              placeholder="اكتب رسالة…"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
            />
            <button className="btn small" onClick={sendMessage} disabled={!draft.trim()}>ابعت</button>
          </div>
        </div>
      )}

      {panel === 'secret' && (
        <div className="chat">
          <div className="chat-head">
            <span>الرسالة السرية</span>
            <span className="chat-lock-note">الحروف بتتبعت بنقلاتك</span>
          </div>
          <p className="hint">
            العب نقلاتك عادي. عشان تقرا الرسالة: حرّك ملكك مربع واحد وارجعه لمربعه — هتظهر الحروف اللي اتكوّنت من النقلات.
          </p>
          <div className="actions" style={{ flexDirection: 'row', gap: 8 }}>
            <button className="btn ghost small" onClick={() => setShowKeys((v) => !v)}>جدول المفاتيح</button>
          </div>
          {!!readOut && (
            <p className="hint" style={{ fontSize: 18, letterSpacing: 4 }}>{readOut}</p>
          )}
          {showKeys && (
            <p className="hint" style={{ fontSize: 12, lineHeight: 1.9 }}>
              كل نقلة قانونية بتترقّم أبجديًا بالمربعات (a1→a2، a1→a3، … ثم a2→a1 …) من ١ لـ٢٨، و١=ا ٢=ب ٣=ت ٤=ث ٥=ج ٦=ح ٧=خ ٨=د ٩=ذ ١٠=ر ١١=ز ١٢=س ١٣=ش ١٤=ص ١٥=ض ١٦=ط ١٧=ظ ١٨=ع ١٩=غ ٢٠=ف ٢١=ق ٢٢=ك ٢٣=ل ٢٤=م ٢٥=ن ٢٦=ه ٢٧=و ٢٨=ي
            </p>
          )}
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}
