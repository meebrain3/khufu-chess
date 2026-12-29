import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { piecePalette } from './theme';
import { Color, PieceType } from '../game/types';

// القطع مرسومة بحروف يونيكود + إطار دهبي، من غير أي مكتبة SVG،
// عشان البناء يبقى مستقر على RN 0.76.
const GLYPHS: Record<PieceType, string> = {
  k: '\u265A',
  q: '\u265B',
  r: '\u265C',
  b: '\u265D',
  n: '\u265E',
  p: '\u265F',
};

export interface PieceGlyphProps {
  type: PieceType;
  color: Color;
  size: number;
}

export function PieceGlyph({ type, color, size }: PieceGlyphProps) {
  const palette = piecePalette[color];
  const glyph = GLYPHS[type];
  const fontSize = size * 0.8;
  return (
    <View style={[styles.wrap, { width: size, height: size }]} pointerEvents="none">
      <View
        style={[
          styles.plinth,
          {
            width: size * 0.52,
            height: Math.max(2, size * 0.06),
            backgroundColor: palette.accent,
            borderRadius: size * 0.06,
            bottom: size * 0.05,
          },
        ]}
      />
      <Text
        allowFontScaling={false}
        style={{
          fontSize,
          lineHeight: fontSize * 1.02,
          color: palette.body,
          textShadowColor: palette.stroke,
          textShadowOffset: { width: 0, height: size * 0.02 },
          textShadowRadius: Math.max(1, size * 0.03),
          includeFontPadding: false,
        }}
      >
        {glyph}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plinth: {
    position: 'absolute',
  },
});
