import { generateLegalMoves, makeMove, parseFEN } from '../src/game/board';
import { Position } from '../src/game/types';

function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1;
  let nodes = 0;
  for (const move of generateLegalMoves(pos)) {
    nodes += perft(makeMove(pos, move), depth - 1);
  }
  return nodes;
}

const cases: { name: string; fen: string; expected: number[] }[] = [
  {
    name: 'start position',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    expected: [20, 400, 8902, 197281],
  },
  {
    name: 'kiwipete',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    expected: [48, 2039, 97862],
  },
  {
    name: 'position 3 (endgame)',
    fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
    expected: [14, 191, 2812, 43238],
  },
  {
    name: 'position 4 (promotions)',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    expected: [6, 264, 9467],
  },
  {
    name: 'position 5',
    fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
    expected: [44, 1486, 62379],
  },
];

let failures = 0;
for (const testCase of cases) {
  const pos = parseFEN(testCase.fen);
  testCase.expected.forEach((expected, i) => {
    const depth = i + 1;
    const started = Date.now();
    const got = perft(pos, depth);
    const ok = got === expected;
    if (!ok) failures += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'} perft(${depth}) ${testCase.name}: ${got} (expected ${expected}) ${Date.now() - started}ms`,
    );
  });
}
console.log(failures === 0 ? 'ALL PERFT TESTS PASSED' : `${failures} PERFT FAILURES`);
process.exit(failures === 0 ? 0 : 1);
