import React from 'react';
import { t } from '../strings';
import { PieceGlyph } from '../pieces';

export function HomeScreen({ onStart }: { onStart: (mode: 'local' | 'ai') => void }) {
  return (
    <div className="screen home">
      <div className="crest">
        <PieceGlyph type="k" color="w" size={96} />
      </div>
      <h1>{t.appName}</h1>
      <p className="tagline">{t.tagline}</p>
      <div className="actions">
        <button className="btn primary" onClick={() => onStart('local')}>{t.playLocal}</button>
        <button className="btn" onClick={() => onStart('ai')}>{t.playAi}</button>
        <button className="btn ghost" disabled>{t.playOnline}</button>
      </div>
      <p className="hint">{t.onlineSoon}</p>
    </div>
  );
}
