import { GameStatus } from '../game/types';

export const t = {
  appName: 'شطرنج الملك خوفو',
  tagline: 'شطرنج بقواعد معروفة، بروح مصر القديمة',
  playLocal: 'لعب على نفس الجهاز',
  playAi: 'لعب مع الفرعون (الكمبيوتر)',
  playOnline: 'لعب أونلاين',
  signIn: 'الدخول بحساب جوجل',
  newGame: 'لعبة جديدة',
  undo: 'تراجع',
  flip: 'اقلب اللوحة',
  back: 'رجوع',
  thinking: 'الفرعون بيفكر…',
  moves: 'النقلات',
  captured: 'القطع المأسورة',
  white: 'الجيش الفاتح',
  black: 'الجيش الغامق',
  promotionTitle: 'اختر قطعة الترقية',
  onlineSoon: 'الأونلاين جاي في المرحلة الجاية',
};

export function statusText(status: GameStatus, turn: 'w' | 'b'): string {
  switch (status) {
    case 'checkmate':
      return turn === 'w' ? 'كش مات — الجيش الغامق كسب' : 'كش مات — الجيش الفاتح كسب';
    case 'stalemate':
      return 'تعادل — الفرعون مش قادر يتحرك ومش في كش';
    case 'draw-50':
      return 'تعادل — ٥٠ نقلة من غير أسر ولا ترقية';
    case 'draw-material':
      return 'تعادل — القطع مش كفاية لكش مات';
    case 'draw-repetition':
      return 'تعادل — نفس الوضع تكرر ٣ مرات';
    case 'check':
      return turn === 'w' ? 'كش على الفرعون الفاتح' : 'كش على الفرعون الغامق';
    default:
      return turn === 'w' ? 'دور الجيش الفاتح' : 'دور الجيش الغامق';
  }
}
