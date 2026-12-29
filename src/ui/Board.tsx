import React from 'react';
import { PieceGlyph } from './pieces';
import { filesArabic, ranksArabic } from './theme';
import { Color, Move, Piece, Position, Square } from '../game/types';

export interface BoardProps {
  position: Position;
  orientation?: Color;
  selected?: Square | null;
  targets?: Square[];
  /** علامة صغيرة على المربع المستهدف: رقم النقلة وحرفها (١ا … ٢٨ي). */
  targetLabels?: Record<number, string>;
  lastMove?: Move | null;
  checkSquare?: Square | null;
  onSquarePress?: (sq: Square) => void;
}

const fileOf = (sq: number) => sq & 7;
const rankOf = (sq: number) => sq >> 3;

export function Board({
  position,
  orientation = 'w',
  selected = null,
  targets = [],
  targetLabels = {},
  lastMove = null,
  checkSquare = null,
  onSquarePress,
}: BoardProps) {
  const targetSet = new Set(targets);
  const squares: number[] = [];
  for (let r = 7; r >= 0; r -= 1) {
    for (let f = 0; f < 8; f += 1) squares.push(r * 8 + f);
  }
  const ordered = orientation === 'w' ? squares : [...squares].reverse();

  return (
    <div className="board" role="grid" aria-label="رقعة الشطرنج">
      {ordered.map((sq) => {
        const file = fileOf(sq);
        const rank = rankOf(sq);
        const dark = (file + rank) % 2 === 0;
        const piece: Piece | null = position.board[sq] ?? null;
        const isLast = Boolean(lastMove && (lastMove.from === sq || lastMove.to === sq));
        const cls = ['square', dark ? 'dark' : 'light',
          selected === sq ? 'selected' : '',
          isLast ? 'last' : '',
          checkSquare === sq ? 'check' : '',
          targetSet.has(sq) ? (piece ? 'capture' : 'target') : ''].filter(Boolean).join(' ');
        const showFile = orientation === 'w' ? rank === 0 : rank === 7;
        const showRank = orientation === 'w' ? file === 0 : file === 7;
        return (
          <button key={sq} type="button" className={cls} onClick={() => onSquarePress?.(sq)}>
            {showRank && <span className="coord rank">{ranksArabic[rank]}</span>}
            {showFile && <span className="coord file">{filesArabic[file]}</span>}
            {piece && <PieceGlyph type={piece.type} color={piece.color} size={40} />}
            {targetSet.has(sq) && !piece && <span className="dot" />}
            {targetSet.has(sq) && targetLabels[sq] && (
              <span className="coord move-label" style={{ position: 'absolute', top: 1, left: 2, fontSize: 10, opacity: 0.95 }}>
                {targetLabels[sq]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
