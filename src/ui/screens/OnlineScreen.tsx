import React, { useState } from 'react';
import { decodeIdToken, signInWithGoogle } from '../../auth/google';
import { clearSession, displayName, loadSession, saveSession, Session } from '../../auth/session';
import { createMatch, joinMatch, registerPlayer } from '../../net/online';
import { t } from '../strings';

export interface OnlineScreenProps {
  onExit: () => void;
  onEnter: (room: { code: string; token: string; sub: string }) => void;
}

export function OnlineScreen({ onExit, onEnter }: OnlineScreenProps) {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [waitingCode, setWaitingCode] = useState('');

  async function signIn() {
    setError('');
    setBusy(true);
    try {
      const profile = await signInWithGoogle();
      const next: Session = { idToken: profile.idToken, email: profile.email, name: profile.name };
      saveSession(next);
      const player = await registerPlayer(profile.idToken);
      const withPlayer = { ...next, playerId: player.playerId, schemaName: player.schemaName };
      saveSession(withPlayer);
      setSession(withPlayer);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function newRoom() {
    if (!session) return;
    setError('');
    setBusy(true);
    try {
      const match = await createMatch(session.idToken);
      setWaitingCode(match.roomCode);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function enterRoom() {
    if (!session) return;
    const roomCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(roomCode)) {
      setError('الكود لازم يكون ٤ إلى ٨ حروف أو أرقام');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await joinMatch(session.idToken, roomCode);
      onEnter({ code: roomCode, token: session.idToken, sub: decodeIdToken(session.idToken).sub });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="screen home">
      <h1>{t.playOnline}</h1>
      {!session ? (
        <>
          <p className="tagline">سجّل بحساب جوجل عشان نعمل لك سكيما خاصة بيك ونلاقيك في الغرف.</p>
          <div className="actions">
            <button className="btn primary" disabled={busy} onClick={signIn}>{busy ? '…' : t.signIn}</button>
            <button className="btn ghost" onClick={onExit}>{t.back}</button>
          </div>
        </>
      ) : (
        <>
          <p className="tagline">أهلاً {displayName(session) ?? 'يا بطل'}</p>
          <div className="actions">
            <button className="btn primary" disabled={busy} onClick={newRoom}>افتح غرفة جديدة</button>
            {waitingCode && (
              <div className="moves" style={{ textAlign: 'center' }}>
                <h2>كود الغرفة</h2>
                <p style={{ fontSize: 28, letterSpacing: 6, margin: '6px 0' }} dir="ltr">{waitingCode}</p>
                <p className="hint">قول الكود لخصمك، وأول ما يدخل تبدأ المباراة.</p>
                <button
                  className="btn small"
                  onClick={() => onEnter({ code: waitingCode, token: session.idToken, sub: decodeIdToken(session.idToken).sub })}
                >
                  ادخل الغرفة
                </button>
              </div>
            )}
            <label className="field">
              <span>أو ادخل بكود غرفة</span>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC123" autoCapitalize="characters" dir="ltr" />
            </label>
            <button className="btn" disabled={busy} onClick={enterRoom}>دخول الغرفة</button>
            <button className="btn ghost" onClick={() => { clearSession(); setSession(null); }}>خروج من الحساب</button>
            <button className="btn ghost" onClick={onExit}>{t.back}</button>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
