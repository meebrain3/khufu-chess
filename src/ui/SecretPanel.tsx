import React, { useState } from 'react';
import { numberToLetter, wordToNumbers } from '../secret/channel';

const S = {
  title: 'الرسالة السرية',
  hint: 'اكتب كلمة أو جملة قصيرة — كل حرف بيتحوّل لرقم، وكل رقم لنقلة على الرقعة.',
  placeholder: 'اكتب الكلمة…',
  send: 'امشي النقلات',
  sent: (n: number) => `${n} حرف — النقلات بتمشي على الرقعة بالترتيب:`,
  needWord: 'اكتب كلمة الأول',
  note: 'الطرف التاني بيفك الرسالة من أرقام النقلات بنفس الترتيب.',
};

export interface SecretPanelProps {
  onSend: (word: string) => void;
  onClose: () => void;
}

export function SecretPanel({ onSend, onClose }: SecretPanelProps) {
  const [word, setWord] = useState('');
  const [numbers, setNumbers] = useState<number[]>([]);
  const [error, setError] = useState('');

  function send() {
    const nums = wordToNumbers(word);
    if (!nums.length) {
      setError(S.needWord);
      return;
    }
    setError('');
    setNumbers(nums);
    onSend(word);
    setWord('');
  }

  return (
    <div className="modal" role="dialog">
      <div className="modal-card">
        <h3>{S.title}</h3>
        <p className="hint">{S.hint}</p>
        <input
          className="secret-input"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder={S.placeholder}
          dir="rtl"
        />
        <div className="actions">
          <button className="btn small primary" onClick={send}>{S.send}</button>
          <button className="btn ghost small" onClick={onClose}>إغلاق</button>
        </div>
        {!!numbers.length && (
          <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.9 }}>
            <p className="hint">{S.sent(numbers.length)}</p>
            <p dir="rtl" style={{ letterSpacing: 2 }}>
              {numbers.map((n) => `${n}${numberToLetter(n)}`).join(' · ')}
            </p>
            <p className="hint">{S.note}</p>
          </div>
        )}
        {!!error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
