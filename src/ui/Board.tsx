import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PieceGlyph } from './pieces';
import { colors, filesArabic, ranksArabic } from './theme';
import { Color, Move, Piece, Position, Square } from '../game/types';

export interface BoardProps {
  position: Position;
  size: number;
  orientation?: Color;
  selected?: Square | null;
  targets?: Square[];
  lastMove?: Move | null;
  checkSquare?: Square | null;
  onSquarePress?: (sq: Square) => void;
}

const indexOf = (file: number, rank: number) => rank * 8 + file;

export function Board({
  position,
  size,
  orientation = 'w',
  selected = null,
  targets = [],
  lastMove = null,
  checkSquare = null,
  onSquarePress,
}: BoardProps) {
  const labelSize = Math.max(10, Math.round(size * 0.028));
  const square = Math.floor((size - labelSize * 2) / 8);
  const boardSize = square * 8;

  const ranks = orientation === 'w' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <View style={[styles.frame, { width: boardSize + labelSize * 2 + 16, padding: 8, direction: 'ltr' }]}>
      <View style={[styles.cornerRow, { width: boardSize }]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <View key={`top-${i}`} style={styles.glyphMark} />
        ))}
      </View>

      <View style={{ flexDirection: 'row' }}>
        <View style={[styles.labels, { width: labelSize }]}>
          {ranks.map((r) => (
            <View key={`r${r}`} style={{ height: square, justifyContent: 'center' }}>
              <Text style={[styles.label, { fontSize: labelSize }]}>{ranksArabic[r]}</Text>
            </View>
          ))}
        </View>

        <View style={{ width: boardSize, height: boardSize, borderWidth: 2, borderColor: colors.gold }}>
          {ranks.map((rank) => (
            <View key={`rank-${rank}`} style={{ flexDirection: 'row' }}>
              {files.map((file) => {
                const sq = indexOf(file, rank);
                const piece: Piece | null = position.board[sq] ?? null;
                const isLight = (file + rank) % 2 === 1;
                const isSelected = selected === sq;
                const isTarget = targets.includes(sq);
                const isLast = lastMove ? lastMove.from === sq || lastMove.to === sq : false;
                const isCheck = checkSquare === sq;
                return (
                  <Pressable
                    key={`sq-${sq}`}
                    onPress={() => onSquarePress?.(sq)}
                    style={[
                      styles.square,
                      {
                        width: square,
                        height: square,
                        backgroundColor: isLight ? colors.sandLight : colors.sandDark,
                      },
                      isLast && styles.lastMove,
                      isSelected && styles.selected,
                      isCheck && styles.check,
                    ]}
                  >
                    {isTarget ? (
                      <View
                        style={[
                          styles.target,
                          {
                            width: piece ? square * 0.9 : square * 0.26,
                            height: piece ? square * 0.9 : square * 0.26,
                            borderRadius: piece ? square * 0.12 : square * 0.2,
                            borderWidth: piece ? 3 : 0,
                          },
                        ]}
                      />
                    ) : null}
                    {piece ? <PieceGlyph type={piece.type} color={piece.color} size={square * 0.98} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={[styles.labels, { width: labelSize }]}>
          {ranks.map((r) => (
            <View key={`r2-${r}`} style={{ height: square }} />
          ))}
        </View>
      </View>

      <View style={[styles.fileRow, { width: boardSize }]}>
        {files.map((f) => (
          <View key={`f${f}`} style={{ width: square, alignItems: 'center' }}>
            <Text style={[styles.label, { fontSize: labelSize }]}>{filesArabic[f]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.stone,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: colors.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  glyphMark: {
    width: 8,
    height: 8,
    backgroundColor: colors.gold,
    transform: [{ rotate: '45deg' }],
  },
  labels: { justifyContent: 'flex-start', alignItems: 'center' },
  label: { color: colors.gold, fontWeight: '700' },
  fileRow: { flexDirection: 'row', marginTop: 4 },
  square: { alignItems: 'center', justifyContent: 'center' },
  lastMove: { borderWidth: 2, borderColor: colors.turquoise },
  selected: { borderWidth: 3, borderColor: colors.gold },
  check: { borderWidth: 3, borderColor: colors.blood },
  target: { position: 'absolute', backgroundColor: 'rgba(42,157,143,0.45)', borderColor: colors.turquoise },
});
