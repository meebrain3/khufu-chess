import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Board } from '../Board';
import { PieceGlyph } from '../pieces';
import { colors, pieceNames } from '../theme';
import { statusText, t } from '../strings';
import { chooseMove } from '../../game/ai';
import { generateLegalMoves, kingSquare } from '../../game/board';
import { GameState, applyMove, gameStatus, movePairs, newGame, toSAN } from '../../game/engine';
import { Color, Move, PieceType, START_FEN, squareName } from '../../game/types';

export interface GameScreenProps {
  mode: 'local' | 'ai';
  width: number;
  initialFen?: string;
  onExit: () => void;
}

export function GameScreen({ mode, width, initialFen = START_FEN, onExit }: GameScreenProps) {
  const [game, setGame] = useState<GameState>(() => newGame(initialFen));
  const [selected, setSelected] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [orientation, setOrientation] = useState<Color>('w');
  const [thinking, setThinking] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: number; to: number } | null>(null);
  const [history, setHistory] = useState<GameState[]>([newGame(initialFen)]);

  const status = useMemo(() => gameStatus(game), [game]);
  const finished = ['checkmate', 'stalemate', 'draw-50', 'draw-material', 'draw-repetition'].includes(status);

  const legal = useMemo(() => generateLegalMoves(game.position), [game]);
  const targets = useMemo(
    () => (selected === null ? [] : legal.filter((m) => m.from === selected).map((m) => m.to)),
    [legal, selected],
  );
  const checkSquare = useMemo(() => {
    if (status !== 'check' && status !== 'checkmate') return null;
    return kingSquare(game.position, game.position.turn);
  }, [game, status]);

  const boardSize = Math.min(width - 24, 520);

  function commit(move: Move) {
    const next = applyMove(game, move);
    setGame(next);
    setHistory((h) => [...h, next]);
    setLastMove(move);
    setSelected(null);
    setPendingPromotion(null);
  }

  function handlePress(sq: number) {
    if (finished) return;
    const piece = game.position.board[sq];
    if (selected !== null) {
      const candidates = legal.filter((m) => m.from === selected && m.to === sq);
      if (candidates.length > 1 && candidates.every((m) => m.promotion)) {
        setPendingPromotion({ from: selected, to: sq });
        return;
      }
      if (candidates.length >= 1) {
        commit(candidates[0]);
        return;
      }
    }
    if (piece && piece.color === game.position.turn) setSelected(sq);
    else setSelected(null);
  }

  // The computer plays the dark army.
  useEffect(() => {
    if (mode !== 'ai') return;
    if (finished) return;
    if (game.position.turn !== 'b') return;
    setThinking(true);
    const timer = setTimeout(() => {
      const move = chooseMove(game.position, 'b', 2);
      if (move) {
        const next = applyMove(game, move);
        setGame(next);
        setHistory((h) => [...h, next]);
        setLastMove(move);
      }
      setThinking(false);
    }, 320);
    return () => clearTimeout(timer);
  }, [game, mode, finished]);

  function undo() {
    if (history.length <= 1) return;
    const previous = history[history.length - 2];
    setHistory(history.slice(0, -1));
    setGame(previous);
    setSelected(null);
    setPendingPromotion(null);
    const previousMove = previous.history[previous.history.length - 1] ?? null;
    setLastMove(previousMove);
  }

  function reset() {
    const fresh = newGame(initialFen);
    setGame(fresh);
    setHistory([fresh]);
    setSelected(null);
    setLastMove(null);
    setPendingPromotion(null);
  }

  const whiteAlive = game.position.board.filter((p) => p && p.color === 'w').length;
  const blackAlive = game.position.board.filter((p) => p && p.color === 'b').length;
  // Both armies start with 16 pieces; the difference is what each side has captured.
  const takenByDark = 16 - whiteAlive;
  const takenByLight = 16 - blackAlive;
  const rows = movePairs(game.history, game);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={onExit} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>{t.back}</Text>
        </Pressable>
        <Text style={styles.title}>{t.appName}</Text>
        <Pressable onPress={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>{t.flip}</Text>
        </Pressable>
      </View>

      <View style={styles.players}>
        <View style={styles.playerChip}>
          <Text style={styles.playerName}>{mode === 'ai' ? 'الفرعون (الكمبيوتر)' : t.black}</Text>
          <Text style={styles.captureCount}>أسَر {takenByDark}</Text>
        </View>
        <View style={[styles.playerChip, game.position.turn === 'w' && styles.playerChipActive]}>
          <Text style={styles.playerName}>{t.white}</Text>
          <Text style={styles.captureCount}>أسَر {takenByLight}</Text>
        </View>
      </View>

      <Board
        position={game.position}
        size={boardSize}
        orientation={orientation}
        selected={selected}
        targets={targets}
        lastMove={lastMove}
        checkSquare={checkSquare}
        onSquarePress={handlePress}
      />

      <Text style={[styles.status, finished && styles.statusFinished]}>
        {thinking ? t.thinking : statusText(status, game.position.turn)}
      </Text>

      <View style={styles.controls}>
        <Pressable style={styles.button} onPress={reset}>
          <Text style={styles.buttonText}>{t.newGame}</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={undo}>
          <Text style={styles.buttonText}>{t.undo}</Text>
        </Pressable>
      </View>

      <View style={styles.movesPanel}>
        <Text style={styles.movesTitle}>{t.moves}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.movesRow}>
          {rows.length === 0 ? <Text style={styles.movesEmpty}>—</Text> : null}
          {rows.map((row) => (
            <View key={row.n} style={styles.movePair}>
              <Text style={styles.moveNumber}>{row.n}.</Text>
              <Text style={styles.moveText}>{row.white}</Text>
              <Text style={styles.moveText}>{row.black ?? ''}</Text>
            </View>
          ))}
        </ScrollView>
        {lastMove ? (
          <Text style={styles.lastMove}>
            آخر نقلة: {pieceNames[lastMove.piece]} {squareName(lastMove.from)} ← {squareName(lastMove.to)}
          </Text>
        ) : null}
      </View>

      {pendingPromotion ? (
        <View style={styles.promotionOverlay}>
          <View style={styles.promotionCard}>
            <Text style={styles.promotionTitle}>{t.promotionTitle}</Text>
            <View style={styles.promotionRow}>
              {(['q', 'r', 'b', 'n'] as PieceType[]).map((type) => (
                <Pressable
                  key={type}
                  style={styles.promotionOption}
                  onPress={() => {
                    const move = legal.find(
                      (m) => m.from === pendingPromotion.from && m.to === pendingPromotion.to && m.promotion === type,
                    );
                    if (move) commit(move);
                  }}
                >
                  <PieceGlyph type={type} color={game.position.turn} size={54} />
                  <Text style={styles.promotionName}>{pieceNames[type]}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night, alignItems: 'center', paddingVertical: 12 },
  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  title: { color: colors.gold, fontSize: 20, fontWeight: '800' },
  smallButton: { borderWidth: 1, borderColor: colors.goldDim, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  smallButtonText: { color: colors.papyrus, fontSize: 12 },
  players: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', paddingHorizontal: 12, marginVertical: 8 },
  playerChip: { backgroundColor: colors.stone, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: colors.goldDim },
  playerChipActive: { borderColor: colors.gold },
  playerName: { color: colors.papyrus, fontSize: 13, fontWeight: '700' },
  captureCount: { color: colors.muted, fontSize: 11 },
  status: { color: colors.turquoise, fontSize: 14, marginTop: 10, fontWeight: '700' },
  statusFinished: { color: colors.gold },
  controls: { flexDirection: 'row', gap: 12, marginTop: 10 },
  button: { backgroundColor: colors.goldDim, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10 },
  buttonText: { color: colors.papyrus, fontWeight: '800' },
  movesPanel: { width: '100%', paddingHorizontal: 14, marginTop: 12 },
  movesTitle: { color: colors.muted, fontSize: 12, marginBottom: 6 },
  movesRow: { gap: 10, paddingRight: 10 },
  movesEmpty: { color: colors.muted },
  movePair: { flexDirection: 'row', gap: 4, backgroundColor: colors.stone, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  moveNumber: { color: colors.muted, fontSize: 12 },
  moveText: { color: colors.papyrus, fontSize: 12, fontWeight: '700' },
  lastMove: { color: colors.muted, fontSize: 11, marginTop: 6 },
  promotionOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center',
  },
  promotionCard: { backgroundColor: colors.stone, borderRadius: 14, padding: 16, borderWidth: 2, borderColor: colors.gold },
  promotionTitle: { color: colors.gold, fontWeight: '800', marginBottom: 10, textAlign: 'center' },
  promotionRow: { flexDirection: 'row', gap: 8 },
  promotionOption: { alignItems: 'center', padding: 6, borderRadius: 10, borderWidth: 1, borderColor: colors.goldDim },
  promotionName: { color: colors.papyrus, fontSize: 11, marginTop: 2 },
});
