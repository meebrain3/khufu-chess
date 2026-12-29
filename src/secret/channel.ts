// قناة الرسائل السرية في «شطرنج الملك خوفو».
// نص عربي -> ضغط ٥ بت للحرف -> تشفير AES-GCM بمفتاح PBKDF2 -> أرقام في
// نظام جذور مختلطة -> نقلات قانونية على الرقعة. والعكس عند الاستقبال.

import { generateLegalMoves, makeMove, parseFEN } from '../game/board';
import { START_FEN, Move, Position } from '../game/types';

// جدول الحروف العربية لقناة الرسائل السرية في «شطرنج الملك خوفو».
// ٢٨ حرفًا + مسافة + ٣ علامات = ٣٢ رمزًا بالظبط، عشان كل رمز يتخزن في ٥ بت.
// الرقم هو اللي بيتحوّل بعدين لنقلة قانونية على الرقعة.

export const ARABIC_SYMBOLS: string[] = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط',
  'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
  ' ', '؟', '!', '.',
];

export const SYMBOL_INDEX: Record<string, number> = Object.fromEntries(
  ARABIC_SYMBOLS.map((s, i) => [s, i]),
);

export const ALPHABET_SIZE = ARABIC_SYMBOLS.length;

/**
 * توحيد شكل الحروف قبل الترميز: الهمزات والألف المقصورة والتاء المربوطة
 * بتتحوّل لأصلها عشان الجدول يفضل ٣٢ رمزًا (٥ بت للحرف).
 * ملاحظة: ده معناه إن «غرفة» بتوصل «غرفه» — توحيد شائع في النصوص العربية.
 */
const NORMALIZE: Record<string, string> = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ء': 'ا',
  'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

export function normalizeArabic(text: string): string {
  return [...text].map((ch) => NORMALIZE[ch] ?? ch).join('');
}

/** رقم الرمز في الجدول، أو -1 لو الرمز مش موجود. */
export function symbolToNumber(ch: string): number {
  return SYMBOL_INDEX[ch] ?? -1;
}

export function numberToSymbol(n: number): string {
  return ARABIC_SYMBOLS[n] ?? '';
}

/** تحويل نص عربي لأرقام الجدول (بدون تشفير) — للعرض والتشخيص فقط. */
export function textToNumbers(text: string): number[] {
  return [...normalizeArabic(text)].map(symbolToNumber).filter((n) => n >= 0);
}

// ضغط النص العربي: كل حرف من جدول الـ٣٨ رمزًا بيتخزن في ٥ بت بدل ١٦ بت
// (UTF-8 للعربي = بايتين للحرف). النص اللي فيه حروف مش في الجدول بيرجع
// لـ UTF-8 عادي مع علامة في أول الحمولة.


const BITS = 5; // ٣٢ رمزًا = ٥ بت بالظبط
const MAX_SYMBOL_BITS = BITS;

export const PAYLOAD_UTF8 = 0;
export const PAYLOAD_PACKED = 1;

const enc = new TextEncoder();
const dec = new TextDecoder();

function packSymbols(codes: number[]): Uint8Array {
  const out = new Uint8Array(Math.ceil((codes.length * BITS) / 8));
  let bitPos = 0;
  for (const code of codes) {
    for (let i = BITS - 1; i >= 0; i -= 1) {
      const bit = (code >> i) & 1;
      if (bit) out[bitPos >> 3] |= 0x80 >> (bitPos & 7);
      bitPos += 1;
    }
  }
  return out;
}

function unpackSymbols(bytes: Uint8Array, count: number): number[] {
  const codes: number[] = [];
  let bitPos = 0;
  for (let n = 0; n < count; n += 1) {
    let code = 0;
    for (let i = 0; i < MAX_SYMBOL_BITS; i += 1) {
      const bit = (bytes[bitPos >> 3] >> (7 - (bitPos & 7))) & 1;
      code = (code << 1) | bit;
      bitPos += 1;
    }
    codes.push(code);
  }
  return codes;
}

/** يرجّع حمولة جاهزة للتشفير: [نوع][عدد الرموز ٢ بايت][بيانات]. */
export function packText(text: string): Uint8Array {
  const chars = [...normalizeArabic(text)];
  const codes: number[] = [];
  let packable = true;
  for (const ch of chars) {
    const idx = SYMBOL_INDEX[ch];
    if (idx === undefined) {
      packable = false;
      break;
    }
    codes.push(idx);
  }
  if (!packable) {
    const raw = enc.encode(text);
    const out = new Uint8Array(1 + raw.length);
    out[0] = PAYLOAD_UTF8;
    out.set(raw, 1);
    return out;
  }
  if (codes.length > 0xffff) throw new Error('الرسالة طويلة جدًا');
  const packed = packSymbols(codes);
  const out = new Uint8Array(3 + packed.length);
  out[0] = PAYLOAD_PACKED;
  out[1] = (codes.length >> 8) & 0xff;
  out[2] = codes.length & 0xff;
  out.set(packed, 3);
  return out;
}

export function unpackText(payload: Uint8Array): string {
  const kind = payload[0];
  if (kind === PAYLOAD_UTF8) return dec.decode(payload.slice(1));
  if (kind !== PAYLOAD_PACKED) throw new Error('حمولة غير معروفة');
  const count = (payload[1] << 8) | payload[2];
  const codes = unpackSymbols(payload.slice(3), count);
  return codes.map((c) => ARABIC_SYMBOLS[c] ?? '').join('');
}
// القناة السرية: تشفير حقيقي (AES-GCM بمفتاح مشتق بـ PBKDF2) ثم ترميز
// الناتج في نقلات قانونية على الرقعة (نظام جذور مختلطة: كل نقلة رقم من
// بين النقلات القانونية في الدور، والرسالة بتتوزّع على أدوار متتالية).


const VERSION = 1;
const PBKDF2_ITERATIONS = 150_000;
const SALT_PREFIX = 'khufu-chess-secret-v1|';
const IV_BYTES = 12;
const TAG_BITS = 128;
const LEN_BYTES = 2; // أقصى طول رسالة مشفّرة = 65535 بايت

function subtle(): SubtleCrypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.subtle) throw new Error('Web Crypto غير متاح في هذه البيئة');
  return c.subtle;
}

const codecEnc = new TextEncoder();
const codecDec = new TextDecoder();

async function deriveKey(code: string): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', codecEnc.encode(code), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey(
    {
      name: 'PBKDF2',
      salt: codecEnc.encode(SALT_PREFIX + code),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export function toBytes(n: bigint, length: number): Uint8Array {
  const out = new Uint8Array(length);
  let v = n;
  for (let i = length - 1; i >= 0; i -= 1) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

export function fromBytes(bytes: Uint8Array): bigint {
  let v = 0n;
  for (const b of bytes) v = (v << 8n) | BigInt(b);
  return v;
}

/** يشفّر حمولة بايتية ويرجّع إطارًا جاهزًا للترميز في نقلات. */
export async function encryptPayload(payload: Uint8Array, code: string): Promise<Uint8Array> {
  const iv = new Uint8Array(IV_BYTES);
  (globalThis as { crypto: Crypto }).crypto.getRandomValues(iv);
  const key = await deriveKey(code);
  const ct = new Uint8Array(
    await subtle().encrypt({ name: 'AES-GCM', iv, tagLength: TAG_BITS }, key, payload as unknown as BufferSource),
  );
  const total = ct.length;
  if (total > 0xffff) throw new Error('الرسالة طويلة جدًا');
  const frame = new Uint8Array(1 + LEN_BYTES + IV_BYTES + ct.length);
  frame[0] = VERSION;
  frame[1] = (total >> 8) & 0xff;
  frame[2] = total & 0xff;
  frame.set(iv, 3);
  frame.set(ct, 3 + IV_BYTES);
  return frame;
}

/** يفكّ الإطار ويرجّع الحمولة، أو يرمي خطأ لو الكود غلط أو البيانات تالفة. */
export async function decryptPayload(frame: Uint8Array, code: string): Promise<Uint8Array> {
  if (frame.length < 3 + IV_BYTES + 16) throw new Error('البيانات ناقصة');
  if (frame[0] !== VERSION) throw new Error('نسخة غير معروفة');
  const total = (frame[1] << 8) | frame[2];
  if (frame.length < 3 + IV_BYTES + total) throw new Error('البيانات ناقصة');
  const iv = frame.slice(3, 3 + IV_BYTES);
  const ct = frame.slice(3 + IV_BYTES, 3 + IV_BYTES + total);
  const key = await deriveKey(code);
  try {
    return new Uint8Array(
      await subtle().decrypt({ name: 'AES-GCM', iv, tagLength: TAG_BITS }, key, ct),
    );
  } catch {
    throw new Error('الكود غلط أو الرسالة اتغيّرت');
  }
}

/** يحوّل إطارًا لأرقام بنظام الجذور المختلطة (كل رقم < جذر دوره). */
export function frameToDigits(frame: Uint8Array, radices: number[]): number[] {
  let value = fromBytes(frame);
  const digits: number[] = [];
  for (let i = 0; i < radices.length; i += 1) {
    const r = BigInt(radices[i]);
    if (r < 2n) throw new Error('جذر أقل من 2 — مفيش تنوّع كافي في النقلات');
    digits.push(Number(value % r));
    value /= r;
    if (value === 0n && digits[digits.length - 1] !== 0) break;
  }
  if (value !== 0n) throw new Error('الرسالة أطول من عدد الأدوار المتاحة');
  return digits;
}

/** يرجّع الإطار من الأرقام (عكسي). */
export function digitsToFrame(digits: number[], radices: number[]): Uint8Array {
  let value = 0n;
  let scale = 1n;
  for (let i = 0; i < digits.length; i += 1) {
    const r = BigInt(radices[i]);
    if (digits[i] < 0 || BigInt(digits[i]) >= r) throw new Error('رقم خارج المدى في دوره');
    value += BigInt(digits[i]) * scale;
    scale *= r;
  }
  const length = Math.max(3, Math.ceil(value.toString(2).length / 8));
  return toBytes(value, length);
}

/** عدد البايتات المطلوبة لرسالة نصية بعد التشفير (تقدير للعرض). */
export function frameLengthFor(text: string): number {
  return 1 + LEN_BYTES + IV_BYTES + codecEnc.encode(text).length + 16;
}

/** يشفّر نصًا عربيًا مضغوطًا (٥ بت للحرف) ويرجّع إطارًا. */
export async function encryptMessage(text: string, code: string): Promise<Uint8Array> {
  return encryptPayload(packText(text), code);
}

/** يفكّ إطارًا ويرجّع النص الأصلي. */
export async function decryptMessage(frame: Uint8Array, code: string): Promise<string> {
  return unpackText(await decryptPayload(frame, code));
}
// حمل الرسالة المشفّرة في نقلات قانونية: كل نقلة = رقم من بين النقلات
// القانونية المتاحة في الدور، والرسالة بتتوزّع على أدوار متتالية.


/**
 * ترتيب النقلات القانونية بشكل ثابت للطرفين، بيفضّل النقلات الهادية
 * (من غير أسر ولا كش) عشان اللعبة تفضل عايشة والرقعة تفضل مليانة —
 * ده بيخلّي كل دور يشيل بتات أكتر، فالرسالة تاخد نقلات أقل.
 */
function orderedLegalMoves(pos: Position): Move[] {
  const legal = generateLegalMoves(pos);
  const score = (m: Move) => (m.captured ? 4 : 0) + (m.promotion ? 2 : 0) + (m.castle ? 1 : 0);
  return legal
    .map((m, i) => ({ m, i, s: score(m) }))
    .sort((a, b) => a.s - b.s || a.m.from - b.m.from || a.m.to - b.m.to || a.i - b.i)
    .map((x) => x.m);
}

function sameMove(a: Move, b: Move): boolean {
  return a.from === b.from && a.to === b.to && (a.promotion ?? '') === (b.promotion ?? '');
}

/** يحوّل رسالة لنقلات قانونية تبدأ من الوضع الحالي. */
export async function encodeMessageInMoves(
  text: string,
  code: string,
  fen: string = START_FEN,
): Promise<Move[]> {
  const frame = await encryptMessage(text, code);
  let value = fromBytes(frame);
  const moves: Move[] = [];
  let pos = parseFEN(fen);
  let guard = 0;
  while (value > 0n) {
    guard += 1;
    if (guard > 2000) throw new Error('الرسالة طويلة جدًا على الرقعة');
    const legal = orderedLegalMoves(pos);
    if (legal.length === 1) {
      // دور إجباري: مالوش رقم، الطرفان بيتخطّوه
      moves.push(legal[0]);
      pos = makeMove(pos, legal[0]);
      continue;
    }
    if (legal.length === 0) throw new Error('الرسالة طويلة على المباراة دي — جرّب رسالة أقصر');
    const radix = BigInt(legal.length);
    const digit = Number(value % radix);
    value /= radix;
    moves.push(legal[digit]);
    pos = makeMove(pos, legal[digit]);
  }
  return moves;
}

/** يفكّ النقلات لنص، بيرمي خطأ لو الكود غلط. */
export async function decodeMessageFromMoves(
  moves: Move[],
  code: string,
  fen: string = START_FEN,
): Promise<string> {
  const position = parseFEN(fen);
  const digits: number[] = [];
  const rads: number[] = [];
  let pos = position;
  for (const move of moves) {
    const legal = orderedLegalMoves(pos);
    const idx = legal.findIndex((m) => sameMove(m, move));
    if (idx < 0) throw new Error('نقلة غير قانونية في التسلسل');
    if (legal.length > 1) {
      digits.push(idx);
      rads.push(legal.length);
    }
    pos = makeMove(pos, legal[idx]);
  }
  const frame = digitsToFrame(digits, rads);
  const padded = frame.length < 3 ? toBytes(fromBytes(frame), 3) : frame;
  return decryptMessage(padded, code);
}

/** كام نقلة محتاجة رسالة بطول معيّن تقريبًا (للعرض في الواجهة). */
export function estimateMoves(text: string): number {
  const packed = packText(text).length;
  const bytes = 1 + 2 + 12 + packed + 16;
  return Math.ceil((bytes * 8) / Math.log2(20));
}

// ===== قناة الحروف: رقم النقلة = رقم الحرف =====

/** ترتيب الحروف: ١=ا … ٢٨=ي (نفس ترتيب الهجاء العربي). */
export const LETTERS = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر',
  'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف',
  'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
];

const LETTER_NORMALIZE: Record<string, string> = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ء': 'ا',
  'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه',
  ' ': ' ', '؟': ' ', '!': ' ', '.': ' ', '،': ' ',
};

/** رقم الحرف من ١ لـ٢٨، أو null لو مش حرف عربي. */
export function letterToNumber(ch: string): number | null {
  const norm = LETTER_NORMALIZE[ch] ?? ch;
  const idx = LETTERS.indexOf(norm);
  return idx >= 0 ? idx + 1 : null;
}

/** الحرف المقابل لرقم من ١ لـ٢٨. */
export function numberToLetter(n: number): string {
  return LETTERS[n - 1] ?? '';
}

/** أرقام الحروف في كلمة (بيتجاهل أي رمز مش عربي). */
export function wordToNumbers(word: string): number[] {
  const out: number[] = [];
  for (const ch of word) {
    const n = letterToNumber(ch);
    if (n) out.push(n);
  }
  return out;
}

/**
 * ترتيب ثابت للنقلات القانونية: أبجدي بالمربعات (a1→a2 قبل a1→a3،
 * وبعدها a2→a1 …)، من ١ لحد ما النقلات تخلص. نفس الترتيب عند الطرفين.
 */
export function orderedMoves(pos: Position): Move[] {
  // ترتيب أبجدي للمربعات: a1, a2, … a8, b1 … h8 — ثابت عند الطرفين.
  const order = (sq: number) => (sq & 7) * 8 + (sq >> 3);
  return generateLegalMoves(pos)
    .map((m, i) => ({ m, i }))
    .sort((a, b) => order(a.m.to) - order(b.m.to) || order(a.m.from) - order(b.m.from) || a.i - b.i)
    .map((x) => x.m);
}

/** رقم النقلة (١ للأولى) في الترتيب الثابت، أو ٠ لو مش موجودة. */
export function moveNumber(pos: Position, move: Move): number {
  const list = orderedMoves(pos);
  const idx = list.findIndex(
    (m) => m.from === move.from && m.to === move.to && (m.promotion ?? '') === (move.promotion ?? ''),
  );
  return idx < 0 ? 0 : idx + 1;
}

/** النقلة اللي رقمها n، أو أقرب رقم متاح لو n مش موجود. */
export function moveForNumber(pos: Position, n: number): { move: Move; exact: boolean } | null {
  const list = orderedMoves(pos);
  if (!list.length) return null;
  if (n >= 1 && n <= list.length) return { move: list[n - 1], exact: true };
  const clamped = Math.min(Math.max(n, 1), list.length);
  return { move: list[clamped - 1], exact: false };
}

/**
 * يفك رسالة من نقلات طرف واحد: بيمشي على النقلات بالترتيب، وكل نقلة
 * بتاعة الطرف المطلوب بتتحوّل لرقمها في الوضع اللي كانت فيه، والرقم لحرف.
 */
export function decodeLetters(
  moves: { from: number; to: number; promotion?: string | null }[],
  fen: string,
  color: 'w' | 'b',
): { letters: string; numbers: number[] } {
  let pos = parseFEN(fen);
  const numbers: number[] = [];
  for (const raw of moves) {
    const move = { from: raw.from, to: raw.to, promotion: (raw.promotion ?? undefined) as Move['promotion'] } as Move;
    if (pos.turn === color) {
      const n = moveNumber(pos, move);
      if (n) numbers.push(n);
    }
    pos = makeMove(pos, move);
  }
  return { letters: numbers.map(numberToLetter).join(''), numbers };
}
