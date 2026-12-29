import React, { useEffect, useMemo, useState } from 'react';
import { Board } from '../Board';
import { PieceGlyph } from '../pieces';
import { pieceNames } from '../theme';
import { statusText, t } from '../strings';
import { chooseMove } from '../../game/ai';
import { generateLegalMoves, kingSquare, makeMove } from '../../game/board';
import { GameState, applyMove, gameStatus, movePairs, newGame } from '../../game/engine';
import { Color, Move, PieceType, START_FEN } from '../../game/types';
import { numberToLetter, orderedMoves } from '../../secret/channel';

export interface GameScreenProps {
  mode: 'local' | 'ai';
  initialFen?: string;
  onExit: () => void;
}

export function GameScreen({ mode, initialFen = START_FEN, onExit }: GameScreenProps) {
  const [game, setGame] = useState<GameState>(() => newGame(initialFen));
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, setPending] = useState<{ from: number; to: number } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [readOut, setReadOut] = useState('');
  const [thinking, setThinking] = useState(false);
  // المباراة مفتوحة: الحروف بتتجمّع مع كل نقلة بيضاء، والجولات بتتكرر من غير ما اللعب يقف.
  const [letters, setLetters] = useState<string[]>([]);
  const [whiteLog, setWhiteLog] = useState<{ piece: string | null; from: number; to: number }[]>([]);
  const [round, setRound] = useState(1);
  const [roundNote, setRoundNote] = useState('');

  const status = gameStatus(game);
  const turn: Color = game.position.turn;
  const finished = status !== 'playing' && status !== 'check';
  // ضد الكمبيوتر المباراة مفتوحة: مفيش قفل للرقعة، بنكمل جولة جديدة تلقائيًا.
  const over = mode === 'local' && finished;
  const lastMove = game.history[game.history.length - 1] ?? null;

  const targets = useMemo(() => {
    if (selected === null) return [];
    return generateLegalMoves(game.position).filter((m) => m.from === selected).map((m) => m.to);
  }, [selected, game]);

  const checkSquare = status === 'check' || status === 'checkmate' ? kingSquare(game.position, turn) : null;

  function playMove(move: Move) {
    if (game.position.turn === 'w') {
      const idx = orderedMoves(game.position).findIndex(
        (m) => m.from === move.from && m.to === move.to && (m.promotion ?? '') === (move.promotion ?? ''),
      );
      if (idx >= 0) setLetters((prev) => [...prev, numberToLetter(idx + 1)]);
      setWhiteLog((prev) => [
        ...prev,
        { piece: game.position.board[move.from]?.type ?? null, from: move.from, to: move.to },
      ]);
    }
    setGame((g) => applyMove(g, move));
    setSelected(null);
    setPending(null);
  }

  function onSquarePress(sq: number) {
    if (over || thinking) return;
    const piece = game.position.board[sq];
    if (selected !== null) {
      const candidates = generateLegalMoves(game.position).filter((m) => m.from === selected && m.to === sq);
      if (candidates.length === 1) { playMove(candidates[0]); return; }
      if (candidates.length > 1) { setPending({ from: selected, to: sq }); return; }
    }
    if (piece && piece.color === turn) setSelected(sq === selected ? null : sq);
    else setSelected(null);
  }

  // الفك: أي قطعة من قطعي تتحرك مربع وترجع لنفس مربعها = فك الرسالة.
  // الملك مش لازم يكون عنده مساحة — الحصان أو الفيل أو الرخ أو الوزير بيعملوا نفس الشغل.
  const roundTrip = useMemo(() => {
    if (whiteLog.length < 2) return false;
    const a = whiteLog[whiteLog.length - 2];
    const b = whiteLog[whiteLog.length - 1];
    return a.from === b.to && a.to === b.from;
  }, [whiteLog]);

  useEffect(() => {
    if (!roundTrip) return;
    // الحروف قبل آخر نقلتين (حركة الملك ذهابًا ورجوع مش جزء من الرسالة).
    const body = letters.slice(0, Math.max(0, letters.length - 2));
    setReadOut(body.length ? body.join(' ') : 'مفيش حروف لسه');
  }, [roundTrip, letters]);

  useEffect(() => {
    if (mode !== 'ai' || over || turn !== 'b') return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const move = chooseMove(game.position, 'b', 2);
      setThinking(false);
      if (move) setGame((g) => applyMove(g, move));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [mode, over, turn, game]);

  // جولة خلصت (كش مات/تعادل) ضد الكمبيوتر: بنبدأ جولة جديدة تلقائيًا والرسالة بتكمل.
  useEffect(() => {
    if (mode !== 'ai' || !finished) return;
    setRoundNote('الجولة خلصت — بدأنا جولة جديدة، رسالتك بتكمل');
    const timer = window.setTimeout(() => {
      setGame(newGame(initialFen));
      setSelected(null);
      setPending(null);
      setRound((r) => r + 1);
      window.setTimeout(() => setRoundNote(''), 2500);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [mode, finished, initialFen]);

  const pairs = movePairs(game.history, game);

  return (
    <div className="screen game">
      <header className="topbar">
        <button className="btn ghost small" onClick={onExit}>{t.back}</button>
        <span className="status">{thinking ? t.thinking : statusText(status, turn)}</span>
        <button className="btn ghost small" onClick={() => setFlipped((f) => !f)}>{t.flip}</button>
      </header>

      <Board
        position={game.position}
        orientation={flipped ? 'b' : 'w'}
        selected={selected}
        targets={targets}
        lastMove={lastMove}
        checkSquare={checkSquare}
        onSquarePress={onSquarePress}
      />

      {mode === 'ai' && (
        <p className="hint" style={{ textAlign: 'center' }}>
          مباراة مفتوحة · جولة {round}{roundNote ? ` · ${roundNote}` : ''}
        </p>
      )}
      {!!readOut && (
        <p className="hint" style={{ textAlign: 'center', fontSize: 18, letterSpacing: 4 }}>{readOut}</p>
      )}

      <div className="controls">
        <button className="btn small" onClick={() => { setGame(newGame(initialFen)); setSelected(null); }}>
          {t.newGame}
        </button>
        <button className="btn small" disabled={game.history.length === 0} onClick={() => {
          setGame((g) => {
            if (g.history.length === 0) return g;
            let next = newGame(initialFen);
            for (const mv of g.history.slice(0, -1)) next = applyMove(next, mv);
            return next;
          });
          setSelected(null);
        }}>{t.undo}</button>
      </div>

      <section className="moves">
        <h2>{t.moves}</h2>
        <ol>
          {pairs.map((p) => (
            <li key={p.n}>
              <span className="num">{p.n}.</span>
              <span>{p.white}</span>
              <span>{p.black ?? ''}</span>
            </li>
          ))}
        </ol>
      </section>

      {pending && (
        <div className="modal" role="dialog">
          <div className="modal-card">
            <h3>{t.promotionTitle}</h3>
            <div className="promo-row">
              {(['q', 'r', 'b', 'n'] as PieceType[]).map((type) => (
                <button key={type} className="promo" onClick={() => {
                  const move = generateLegalMoves(game.position)
                    .find((m) => m.from === pending.from && m.to === pending.to && m.promotion === type);
                  if (move) playMove(move);
                }}>
                  <PieceGlyph type={type} color={turn} size={48} />
                  <span>{pieceNames[type]}</span>
                </button>
              ))}
            </div>
            <button className="btn ghost small" onClick={() => setPending(null)}>إلغاء</button>
          </div>
        </div>
      )}
    </div>
  );
}
