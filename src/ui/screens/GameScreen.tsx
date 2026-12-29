import React, { useEffect, useMemo, useState } from 'react';
import { Board } from '../Board';
import { PieceGlyph } from '../pieces';
import { pieceNames } from '../theme';
import { statusText, t } from '../strings';
import { chooseMove } from '../../game/ai';
import { generateLegalMoves, kingSquare } from '../../game/board';
import { GameState, applyMove, gameStatus, movePairs, newGame } from '../../game/engine';
import { Color, Move, PieceType, START_FEN } from '../../game/types';
import { SecretPanel } from '../SecretPanel';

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
  const [thinking, setThinking] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);

  const status = gameStatus(game);
  const turn: Color = game.position.turn;
  const over = status !== 'playing' && status !== 'check';
  const lastMove = game.history[game.history.length - 1] ?? null;

  const targets = useMemo(() => {
    if (selected === null) return [];
    return generateLegalMoves(game.position).filter((m) => m.from === selected).map((m) => m.to);
  }, [selected, game]);

  const checkSquare = status === 'check' || status === 'checkmate' ? kingSquare(game.position, turn) : null;

  function playMove(move: Move) {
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

  const pairs = movePairs(game.history, game);

  return (
    <div className="screen game">
      <header className="topbar">
        <button className="btn ghost small" onClick={onExit}>{t.back}</button>
        <span className="status">{thinking ? t.thinking : statusText(status, turn)}</span>
        <button className="btn ghost small wand" aria-label="الرسالة السرية" onClick={() => setSecretOpen(true)}>✒</button>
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

      {secretOpen && (
        <SecretPanel
          game={game}
          startFen={initialFen}
          onPlaySequence={(seq) => {
            setGame((g) => {
              let next = g;
              for (const mv of seq) next = applyMove(next, mv);
              return next;
            });
            setSelected(null);
          }}
          onClose={() => setSecretOpen(false)}
        />
      )}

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
