import React, { useState } from 'react';
import { ALPHABET_SIZE, decodeMessageFromMoves, encodeMessageInMoves, estimateMoves } from '../secret/channel';
import { applyMove, toSAN } from '../game/engine';
import { GameState, newGame } from '../game/engine';
import { toFEN } from '../game/board';
import { Move } from '../game/types';
const S = {
  title: 'الرسالة السرية',
  encodeTab: 'تشفير',
  decodeTab: 'فك',
  code: 'الكود السري',
  message: 'الرسالة',
  generate: 'ولّد النقلات',
  generated: (n: number) => `الرسالة اتوزّعت على ${n} نقلة — امشيها بالترتيب:`,
  playThem: 'امشي النقلات',
  skip: 'ابدأ من النقلة رقم (٠ = من أول اللعبة)',
  decodeBtn: 'فك الرسالة',
  alphabet: (n: number) => `الجدول: ${n} رمزًا عربيًا (٥ بت للحرف) — كل نقلة رقم من النقلات القانونية، والتشفير AES-GCM بمفتاح من الكود (PBKDF2).`,
  needCode: 'اكتب الكود السري الأول',
  needText: 'اكتب الرسالة الأول',
  estimate: (n: number) => `تقريبًا ${n} نقلة للرسالة دي.`,
  cancel: 'إلغاء',
};

export interface SecretPanelProps {
  game: GameState;
  startFen: string;
  onPlaySequence: (moves: Move[]) => void;
  onClose: () => void;
}

export function SecretPanel({ game, startFen, onPlaySequence, onClose }: SecretPanelProps) {
  const [tab, setTab] = useState<'encode' | 'decode'>('encode');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [moves, setMoves] = useState<Move[] | null>(null);
  const [plain, setPlain] = useState('');
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const positionFen = toFEN(game.position);

  async function doEncode() {
    setError('');
    setMoves(null);
    if (!code.trim()) return setError(S.needCode);
    if (!message.trim()) return setError(S.needText);
    setBusy(true);
    try {
      const seq = await encodeMessageInMoves(message, code, positionFen);
      setMoves(seq);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function doDecode() {
    setError('');
    setPlain('');
    if (!code.trim()) return setError(S.needCode);
    const skip = Math.max(0, Math.min(offset, game.history.length));
    let fen = startFen;
    if (skip > 0) {
      let st = newGame(startFen);
      for (const mv of game.history.slice(0, skip)) st = applyMove(st, mv);
      fen = toFEN(st.position);
    }
    setBusy(true);
    try {
      const text = await decodeMessageFromMoves(game.history.slice(skip), code, fen);
      setPlain(text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const sanList = moves
    ? moves.map((mv, i) => {
        let st = game;
        for (let k = 0; k < i; k += 1) st = applyMove(st, moves[k]);
        return toSAN(st, mv);
      })
    : [];

  return (
    <div className="modal" role="dialog" aria-label={S.title}>
      <style>{SECRET_CSS}</style>
      <div className="modal-card secret-card">
        <div className="secret-tabs">
          <button className={tab === 'encode' ? 'tab on' : 'tab'} onClick={() => setTab('encode')}>{S.encodeTab}</button>
          <button className={tab === 'decode' ? 'tab on' : 'tab'} onClick={() => setTab('decode')}>{S.decodeTab}</button>
        </div>

        <label className="field">
          <span>{S.code}</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="••••" autoCapitalize="none" />
        </label>

        {tab === 'encode' ? (
          <>
            <label className="field">
              <span>{S.message}</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
            </label>
            <p className="hint">{S.estimate(estimateMoves(message || ' '))}</p>
            <button className="btn primary" disabled={busy} onClick={doEncode}>{busy ? '…' : S.generate}</button>
            {moves && (
              <div className="secret-result">
                <p>{S.generated(moves.length)}</p>
                <p className="san" dir="ltr">{sanList.join(' ')}</p>
                <button className="btn small" onClick={() => { onPlaySequence(moves); setMoves(null); onClose(); }}>
                  {S.playThem}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <label className="field">
              <span>{S.skip}</span>
              <input
                type="number"
                min={0}
                value={offset}
                onChange={(e) => setOffset(Number(e.target.value) || 0)}
              />
            </label>
            <button className="btn primary" disabled={busy} onClick={doDecode}>{busy ? '…' : S.decodeBtn}</button>
            {plain && <p className="secret-plain">{plain}</p>}
          </>
        )}

        {error && <p className="error">{error}</p>}
        <p className="hint">{S.alphabet(ALPHABET_SIZE)}</p>
        <button className="btn ghost small" onClick={onClose}>{S.cancel}</button>
      </div>
    </div>
  );
}


const SECRET_CSS = `
.secret-card { width: min(420px, 92vw); text-align: right; display: flex; flex-direction: column; gap: 10px; max-height: 86vh; overflow: auto; }
.secret-tabs { display: flex; gap: 6px; }
.secret-tabs .tab { flex: 1; background: transparent; border: 1px solid rgba(217,169,40,.25); color: #B9A986; border-radius: 10px; padding: 8px; font: inherit; font-size: 14px; }
.secret-tabs .tab.on { background: rgba(217,169,40,.16); color: #D9A928; border-color: #D9A928; }
.secret-card .field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #B9A986; }
.secret-card .field input, .secret-card .field textarea { background: rgba(244,230,200,.06); border: 1px solid rgba(217,169,40,.25); border-radius: 10px; padding: 10px; color: #F4E6C8; font: inherit; font-size: 15px; resize: vertical; }
.secret-result { display: flex; flex-direction: column; gap: 8px; }
.secret-result .san { font-size: 12px; color: #F4E6C8; background: rgba(244,230,200,.05); border-radius: 8px; padding: 8px; word-break: break-word; }
.secret-plain { background: rgba(217,169,40,.12); border: 1px solid rgba(217,169,40,.35); border-radius: 10px; padding: 10px; font-size: 15px; color: #F4E6C8; }
.secret-card .error { color: #E2775F; font-size: 13px; margin: 0; }
`;
