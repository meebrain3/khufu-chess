import React, { useEffect, useRef, useState } from 'react';
import { decodeIdToken, isNativePlatform, renderGoogleButton, signInWithGoogle } from '../../auth/google';
import { forceFreshToken, freshToken } from '../../auth/google';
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
  const native = isNativePlatform();
  const googleBtn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session || native) return;
    const el = googleBtn.current;
    if (!el) return;
    let alive = true;
    renderGoogleButton(
      el,
      (profile) => {
        if (!alive) return;
        void completeSignIn(profile.idToken, profile.email, profile.name);
      },
      (err) => {
        if (alive) setError(err.message);
      },
    ).catch((err: Error) => {
      if (alive) setError(err.message);
    });
    return () => {
      alive = false;
      if (el) el.innerHTML = '';
    };
  }, [session, native]);

  async function completeSignIn(idToken: string, email: string | null, name: string | null) {
    setError('');
    setBusy(true);
    try {
      const next: Session = { idToken, email, name };
      saveSession(next);
      const player = await registerPlayer(idToken);
      const withPlayer = { ...next, playerId: player.playerId, schemaName: player.schemaName };
      saveSession(withPlayer);
      setSession(withPlayer);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function signIn() {
    setError('');
    setBusy(true);
    try {
      const profile = await signInWithGoogle();
      await completeSignIn(profile.idToken, profile.email, profile.name);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }


  // أي طلب بيروح بتوكن صالح، ولو السيرفر قال إنه منتهي بنجدد ونعيد مرة واحدة.
  async function withFreshToken<T>(call: (token: string) => Promise<T>): Promise<{ result: T; token: string }> {
    const token = await freshToken(session?.idToken ?? null);
    try {
      return { result: await call(token), token };
    } catch (e) {
      const message = (e as Error).message ?? '';
      if (!/expired|401|منتهي/i.test(message)) throw e;
      const next = await forceFreshToken();
      return { result: await call(next), token: next };
    }
  }

  async function newRoom() {
    if (!session) return;
    setError('');
    setBusy(true);
    try {
      const { result: match } = await withFreshToken((tok) => createMatch(tok));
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
      const { token } = await withFreshToken((tok) => joinMatch(tok, roomCode));
      onEnter({ code: roomCode, token, sub: decodeIdToken(token).sub });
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
            {native ? (
              <button className="btn primary" disabled={busy} onClick={signIn}>{busy ? '…' : t.signIn}</button>
            ) : (
              <div ref={googleBtn} style={{ display: 'flex', justifyContent: 'center' }} />
            )}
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
