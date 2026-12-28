import { findLegalMove, generateLegalMoves, makeMove, parseFEN } from '../src/game/board';
import { applyMove, gameStatus, newGame, toSAN } from '../src/game/engine';
import { Move, squareFromName } from '../src/game/types';

let failures = 0;
function check(name: string, condition: boolean, detail = '') {
  if (!condition) {
    failures += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    console.log(`PASS ${name}`);
  }
}

{
  let state = newGame();
  const play = (from: string, to: string) => {
    const move = findLegalMove(state.position, squareFromName(from), squareFromName(to));
    if (!move) throw new Error(`illegal ${from}${to}`);
    state = applyMove(state, move);
    return move;
  };
  play('f2', 'f3');
  play('e7', 'e5');
  play('g2', 'g4');
  const mate = play('d8', 'h4');
  check("fool's mate detected", gameStatus(state) === 'checkmate', gameStatus(state));
  check('mate SAN is Qh4#', toSAN({ ...state, history: state.history.slice(0, 3) }, mate) === 'Qh4#');
}

{
  const state = { position: parseFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), history: [], seen: [] };
  check('stalemate detected', gameStatus(state) === 'stalemate', gameStatus(state));
}

{
  const pos = parseFEN('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  const move = findLegalMove(pos, squareFromName('e5'), squareFromName('f6'));
  check('en passant is legal', Boolean(move?.enPassant));
  const after = makeMove(pos, move!);
  check('en passant clears the captured pawn', after.board[squareFromName('f5')] === null);
}

{
  const open = parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const moves = generateLegalMoves(open);
  check('white can castle both ways', moves.some((m) => m.castle === 'k') && moves.some((m) => m.castle === 'q'));

  const attacked = parseFEN('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1');
  const moves2 = generateLegalMoves(attacked);
  check('cannot castle through an attacked square', !moves2.some((m) => m.castle === 'k'));

  const inCheck = parseFEN('r3k2r/8/8/8/8/8/4r3/R3K2R w KQkq - 0 1');
  const moves3 = generateLegalMoves(inCheck);
  check('cannot castle out of check', !moves3.some((m) => Boolean(m.castle)));
}

{
  const pos = parseFEN('8/P7/8/8/8/8/8/k6K w - - 0 1');
  const promotions = generateLegalMoves(pos).filter((m) => m.from === squareFromName('a7'));
  check('promotion offers four pieces', promotions.length === 4, String(promotions.length));
  const queen = promotions.find((m) => m.promotion === 'q')!;
  const after = makeMove(pos, queen);
  check('promoted to queen', after.board[squareFromName('a8')]?.type === 'q');
}

{
  const pos = parseFEN('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1');
  const kingMoves = generateLegalMoves(pos).filter((m) => m.piece === 'k');
  check('king cannot step onto the rook file', !kingMoves.some((m) => (m.to & 7) === 4));
}

{
  let state = newGame();
  const play = (from: string, to: string) => {
    const move = findLegalMove(state.position, squareFromName(from), squareFromName(to))!;
    state = applyMove(state, move);
  };
  play('g1', 'f3');
  play('g8', 'f6');
  play('f3', 'g1');
  play('f6', 'g8');
  play('g1', 'f3');
  play('g8', 'f6');
  play('f3', 'g1');
  play('f6', 'g8');
  check('threefold repetition', gameStatus(state) === 'draw-repetition', gameStatus(state));
}

{
  const fifty = { position: parseFEN('8/8/8/4k3/8/4K3/8/7R w - - 100 80'), history: [], seen: [] };
  check('fifty-move draw', gameStatus(fifty) === 'draw-50', gameStatus(fifty));
  const bare = { position: parseFEN('4k3/8/8/8/8/8/8/4KB2 w - - 0 1'), history: [], seen: [] };
  check('king and bishop is a draw', gameStatus(bare) === 'draw-material', gameStatus(bare));
}

{
  let state = newGame();
  const san: string[] = [];
  const line: [string, string][] = [
    ['e2', 'e4'], ['e7', 'e5'], ['g1', 'f3'], ['b8', 'c6'], ['f1', 'b5'], ['a7', 'a6'],
  ];
  for (const [from, to] of line) {
    const move: Move = findLegalMove(state.position, squareFromName(from), squareFromName(to))!;
    san.push(toSAN(state, move));
    state = applyMove(state, move);
  }
  check('SAN opening line', san.join(' ') === 'e4 e5 Nf3 Nc6 Bb5 a6', san.join(' '));
}

{
  const pos = parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const state = { position: pos, history: [], seen: [] };
  const castle = generateLegalMoves(pos).find((m) => m.castle === 'k')!;
  check('kingside castling SAN', toSAN(state, castle) === 'O-O', toSAN(state, castle));
}

console.log(failures === 0 ? 'ALL RULE TESTS PASSED' : `${failures} RULE TEST FAILURES`);
process.exit(failures === 0 ? 0 : 1);
