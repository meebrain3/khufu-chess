import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { piecePalette } from './theme';
import { Color, PieceType } from '../game/types';

type Palette = typeof piecePalette.w;

/** Hand-drawn 2D pieces in a pharaonic style, each in a 100x100 box. */

function Base({ p }: { p: Palette }) {
  return (
    <G>
      <Rect x={22} y={84} width={56} height={10} rx={3} fill={p.accent} stroke={p.stroke} strokeWidth={2} />
      <Rect x={28} y={80} width={44} height={5} rx={2} fill={p.shade} stroke={p.stroke} strokeWidth={1.5} />
    </G>
  );
}

function Pharaoh({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Path d="M30 84 L34 62 L66 62 L70 84 Z" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Path d="M36 62 L36 40 L64 40 L64 62 Z" fill={p.body} stroke={p.stroke} strokeWidth={2} />
      <Path d="M36 40 L28 46 L26 66 L36 62 Z" fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Path d="M64 40 L72 46 L74 66 L64 62 Z" fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Ellipse cx={50} cy={48} rx={11} ry={12} fill={p.body} stroke={p.stroke} strokeWidth={2} />
      <Path d="M40 36 C40 22 44 14 50 8 C56 14 60 22 60 36 Z" fill={p.accent} stroke={p.stroke} strokeWidth={2} />
      <Path d="M44 36 C44 30 56 30 56 36" fill="none" stroke={p.stroke} strokeWidth={1.5} />
      <Circle cx={50} cy={30} r={3.2} fill={p.accent} stroke={p.stroke} strokeWidth={1.5} />
      <Rect x={46} y={58} width={8} height={12} rx={2} fill={p.accent} stroke={p.stroke} strokeWidth={1.5} />
      <Circle cx={46} cy={46} r={1.6} fill={p.eye} />
      <Circle cx={54} cy={46} r={1.6} fill={p.eye} />
    </G>
  );
}

function Vizier({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Path d="M32 84 L36 58 L64 58 L68 84 Z" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Path d="M36 60 C42 66 58 66 64 60" fill="none" stroke={p.accent} strokeWidth={3} />
      <Path d="M34 44 C26 28 40 20 50 27 C60 20 74 28 66 44" fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Circle cx={50} cy={22} r={9} fill={p.accent} stroke={p.stroke} strokeWidth={2} />
      <Ellipse cx={50} cy={48} rx={10} ry={11} fill={p.body} stroke={p.stroke} strokeWidth={2} />
      <Path d="M40 44 L32 52 L32 64 L40 60 Z" fill={p.shade} stroke={p.stroke} strokeWidth={1.8} />
      <Path d="M60 44 L68 52 L68 64 L60 60 Z" fill={p.shade} stroke={p.stroke} strokeWidth={1.8} />
      <Circle cx={46} cy={48} r={1.5} fill={p.eye} />
      <Circle cx={54} cy={48} r={1.5} fill={p.eye} />
    </G>
  );
}

function Elephant({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Ellipse cx={26} cy={52} rx={12} ry={16} fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Ellipse cx={74} cy={52} rx={12} ry={16} fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Path d="M32 46 C32 28 68 28 68 46 L68 66 C68 78 60 84 50 84 C40 84 32 78 32 66 Z" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Path d="M44 70 L44 88 C44 94 56 94 56 88 L56 70" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Path d="M38 74 C34 82 36 86 40 88" fill="none" stroke={p.accent} strokeWidth={3} />
      <Path d="M62 74 C66 82 64 86 60 88" fill="none" stroke={p.accent} strokeWidth={3} />
      <Path d="M32 44 L68 44" stroke={p.accent} strokeWidth={4} />
      <Circle cx={42} cy={56} r={2} fill={p.eye} />
      <Circle cx={58} cy={56} r={2} fill={p.eye} />
    </G>
  );
}

function Horse({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Path
        d="M32 84 L34 60 C34 48 40 40 48 34 L56 28 L54 18 L62 24 L68 16 L70 30 C76 40 74 52 66 58 L64 84 Z"
        fill={p.body}
        stroke={p.stroke}
        strokeWidth={2.5}
      />
      <Path d="M52 30 C60 34 66 44 66 56" fill="none" stroke={p.accent} strokeWidth={4} />
      <Path d="M58 40 L70 44" stroke={p.shade} strokeWidth={3} />
      <Circle cx={64} cy={34} r={2} fill={p.eye} />
    </G>
  );
}

function Barque({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Path d="M18 72 C32 86 68 86 82 72 L78 62 L22 62 Z" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Path d="M22 66 L78 66" stroke={p.accent} strokeWidth={2} />
      <Line x1={50} y1={16} x2={50} y2={62} stroke={p.stroke} strokeWidth={3} />
      <Path d="M54 20 L74 60 L54 60 Z" fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Line x1={30} y1={62} x2={24} y2={80} stroke={p.stroke} strokeWidth={2} />
      <Line x1={70} y1={62} x2={76} y2={80} stroke={p.stroke} strokeWidth={2} />
      <Circle cx={50} cy={16} r={2.5} fill={p.accent} stroke={p.stroke} strokeWidth={1} />
    </G>
  );
}

function Soldier({ p }: { p: Palette }) {
  return (
    <G>
      <Base p={p} />
      <Line x1={72} y1={18} x2={72} y2={82} stroke={p.stroke} strokeWidth={2.5} />
      <Polygon points="72,10 68,20 76,20" fill={p.accent} stroke={p.stroke} strokeWidth={1.5} />
      <Path d="M38 84 L41 58 L59 58 L62 84 Z" fill={p.body} stroke={p.stroke} strokeWidth={2.5} />
      <Ellipse cx={36} cy={68} rx={8} ry={12} fill={p.shade} stroke={p.stroke} strokeWidth={2} />
      <Circle cx={50} cy={46} r={9.5} fill={p.body} stroke={p.stroke} strokeWidth={2} />
      <Path d="M40 44 C40 32 60 32 60 44 Z" fill={p.accent} stroke={p.stroke} strokeWidth={2} />
      <Circle cx={47} cy={47} r={1.4} fill={p.eye} />
      <Circle cx={53} cy={47} r={1.4} fill={p.eye} />
    </G>
  );
}

const GLYPHS: Record<PieceType, React.FC<{ p: Palette }>> = {
  k: Pharaoh,
  q: Vizier,
  b: Elephant,
  n: Horse,
  r: Barque,
  p: Soldier,
};

export interface PieceGlyphProps {
  type: PieceType;
  color: Color;
  size: number;
}

export function PieceGlyph({ type, color, size }: PieceGlyphProps) {
  const Glyph = GLYPHS[type];
  const palette = piecePalette[color];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Glyph p={palette} />
    </Svg>
  );
}
