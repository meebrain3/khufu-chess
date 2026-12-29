import {
  ARABIC_SYMBOLS,
  decryptMessage,
  decodeMessageFromMoves,
  encodeMessageInMoves,
  encryptMessage,
  normalizeArabic,
  textToNumbers,
} from '../src/secret/channel';
import { applyMove, newGame, toSAN } from '../src/game/engine';

let failures = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) console.log(`PASS ${name}`);
  else {
    failures += 1;
    console.log(`FAIL ${name}${detail ? ' — ' + detail : ''}`);
  }
}

async function main() {
  check('جدول الحروف 32 رمزًا (5 بت)', ARABIC_SYMBOLS.length === 32, String(ARABIC_SYMBOLS.length));
  check('حروف عربية بأرقام', textToNumbers('الملك خوفو').length === 10, JSON.stringify(textToNumbers('الملك خوفو')));

  const code = 'خوفو-1954';
  const msg = 'الملك خوفو بيبعتلك سلام من الغرفة السرية';

  const frame = await encryptMessage(msg, code);
  const back = await decryptMessage(frame, code);
  check('تشفير/فك تشفير AES-GCM', back === normalizeArabic(msg), back);

  let wrong = '';
  try {
    await decryptMessage(frame, 'كود غلط');
  } catch (e) {
    wrong = (e as Error).message;
  }
  check('كود غلط بيترفض', wrong.includes('الكود غلط'), wrong);

  const moves = await encodeMessageInMoves(msg, code);
  check('الرسالة اتوزّعت على نقلات', moves.length >= 1, String(moves.length));
  const decoded = await decodeMessageFromMoves(moves, code);
  check('فك الرسالة من النقلات', decoded === normalizeArabic(msg), decoded);

  let state = newGame();
  const sans: string[] = [];
  for (const m of moves) {
    sans.push(toSAN(state, m));
    state = applyMove(state, m);
  }
  check('كل النقلات قانونية (SAN)', sans.every((s) => s.length > 0), sans.join(' '));
  console.log('  نقلات الرسالة: ' + sans.join(' '));

  console.log(`  الرسالة (${[...msg].length} حرف) خدت ${moves.length} نقلة`);

  const long = 'س'.repeat(60);
  const longMoves = await encodeMessageInMoves(long, code);
  const longBack = await decodeMessageFromMoves(longMoves, code);
  check('رسالة 60 حرف', longBack === normalizeArabic(long), `${longMoves.length} نقلة`);

  let tooLong = '';
  try {
    await encodeMessageInMoves('س'.repeat(2000), code);
  } catch (e) {
    tooLong = (e as Error).message;
  }
  check('رسالة أطول من اللعبة بترفض بوضوح', tooLong.length > 0, tooLong);

  // نص فيه حروف إنجليزية/أرقام بيرجع لـ UTF-8 ويفضل شغال
  const mixed = 'Khufu 1954 خوفو';
  const mixedMoves = await encodeMessageInMoves(mixed, code);
  check('نص مختلط', (await decodeMessageFromMoves(mixedMoves, code)) === mixed, `${mixedMoves.length} نقلة`);

  const withHamza = 'أهلا يا غرفة الأسرار';
  const hm = await encodeMessageInMoves(withHamza, code);
  const hb = await decodeMessageFromMoves(hm, code);
  check('توحيد الهمزة/التاء المربوطة', hb === normalizeArabic(withHamza), `${hb} | ${hm.length} نقلة`);

  console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURES`);
  if (failures) process.exit(1);
}

main().catch((e) => {
  console.error('ERROR', e);
  process.exit(1);
});
