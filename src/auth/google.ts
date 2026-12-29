// الدخول بحساب جوجل.
// على الويب: زرار جوجل الرسمي (Google Identity Services) — الـclient id بييجي من
// متغير البناء VITE_GOOGLE_CLIENT_ID.
// على أندرويد: تسجيل دخول أصلي عن طريق Credential Manager (جوجل بتمنع الدخول
// جوه WebView بسياسة disallowed_useragent)، وبنستخدم نفس الـweb client id
// عشان الـID token يطلع بنفس الـaudience اللي الـWorker بيتحقق منه.

import { Capacitor } from '@capacitor/core';
import { loadSession, updateSessionToken } from './session';

export interface GoogleProfile {
  idToken: string;
  email: string | null;
  name: string | null;
  sub: string;
}

interface GisCredentialResponse {
  credential?: string;
}

interface GisClient {
  initialize: (config: { client_id: string; callback: (r: GisCredentialResponse) => void }) => void;
  prompt: () => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GisClient } };
  }
}

function clientId(): string {
  const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
  const id = env.VITE_GOOGLE_CLIENT_ID ?? '';
  if (!id) throw new Error('الدخول بجوجل لسه مش متظبّط: مفيش client id في البناء');
  return id;
}

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGis(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('تعذّر تحميل خدمة دخول جوجل'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** يفك حمولة توكن جوجل (JWT) من غير تحقق — للقراءة المحلية بس. */
export function decodeIdToken(idToken: string): { sub: string; email: string | null; name: string | null } {
  const parts = idToken.split('.');
  if (parts.length < 2) throw new Error('توكن غير صالح');
  const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    atob(payload)
      .split('')
      .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
      .join(''),
  );
  const data = JSON.parse(json) as { sub?: string; email?: string; name?: string };
  if (!data.sub) throw new Error('توكن غير صالح');
  return { sub: data.sub, email: data.email ?? null, name: data.name ?? null };
}

function profileFromToken(idToken: string): GoogleProfile {
  return { idToken, ...decodeIdToken(idToken) };
}

// ===== أندرويد / iOS: تسجيل دخول أصلي =====

let socialReady = false;

export async function signInWithGoogle(): Promise<GoogleProfile> {
  if (!isNativePlatform()) throw new Error('على الويب استخدم زرار جوجل');
  const webClientId = clientId();
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  if (!socialReady) {
    await SocialLogin.initialize({ google: { webClientId, mode: 'online' } });
    socialReady = true;
  }
  const res = await SocialLogin.login({ provider: 'google', options: { scopes: ['email', 'profile'] } });
  const result = res.result as { idToken?: string | null };
  const idToken = result?.idToken ?? null;
  if (!idToken) throw new Error('جوجل ما رجّعش توكن');
  return profileFromToken(idToken);
}

// ===== الويب: زرار جوجل الرسمي =====

/** بيرسم زرار جوجل الرسمي جوه العنصر ويرجّع بيانات اللاعب لما يدوس عليه. */
export async function renderGoogleButton(
  parent: HTMLElement,
  onProfile: (profile: GoogleProfile) => void,
  onError: (error: Error) => void,
): Promise<void> {
  await loadGis();
  const id = window.google?.accounts?.id;
  if (!id) throw new Error('خدمة دخول جوجل مش متاحة');
  parent.innerHTML = '';
  id.initialize({
    client_id: clientId(),
    callback: (response) => {
      if (!response.credential) {
        onError(new Error('جوجل ما رجّعش توكن'));
        return;
      }
      try {
        onProfile(profileFromToken(response.credential));
      } catch (error) {
        onError(error as Error);
      }
    },
  });
  id.renderButton(parent, {
    theme: 'filled_black',
    size: 'large',
    shape: 'pill',
    text: 'signin_with',
    locale: 'ar',
    width: 280,
  });
}

/** وقت انتهاء التوكن (ثواني يونكس) من غير تحقق — للقراءة المحلية بس. */
export function tokenExpiresAt(idToken: string): number {
  try {
    const parts = idToken.split('.');
    if (parts.length < 2) return 0;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const data = JSON.parse(atob(payload)) as { exp?: number };
    return typeof data.exp === 'number' ? data.exp : 0;
  } catch {
    return 0;
  }
}

/** بيجيب توكن جوجل جديد بنفس الحساب (من غير ما المستخدم يدخل بيانات تاني). */
export async function refreshIdToken(): Promise<string> {
  if (isNativePlatform()) {
    const webClientId = clientId();
    const { SocialLogin } = await import('@capgo/capacitor-social-login');
    if (!socialReady) {
      await SocialLogin.initialize({ google: { webClientId, mode: 'online' } });
      socialReady = true;
    }
    const res = await SocialLogin.login({ provider: 'google', options: { scopes: ['email', 'profile'] } });
    const idToken = (res.result as { idToken?: string | null })?.idToken ?? null;
    if (!idToken) throw new Error('جوجل ما رجّعش توكن جديد');
    return idToken;
  }
  await loadGis();
  const id = window.google?.accounts?.id;
  if (!id) throw new Error('خدمة دخول جوجل مش متاحة');
  return new Promise<string>((resolve, reject) => {
    let done = false;
    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('الجلسة خلصت — اعمل دخول تاني بزرار جوجل'));
    }, 20000);
    id.initialize({
      client_id: clientId(),
      callback: (response) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        if (!response.credential) {
          reject(new Error('جوجل ما رجّعش توكن جديد'));
          return;
        }
        resolve(response.credential);
      },
    });
    id.prompt();
  });
}

// ===== ضمان توكن صالح =====

const SAFETY_WINDOW_SECONDS = 120;

let refreshing: Promise<string> | null = null;

function needsRefresh(idToken: string): boolean {
  const exp = tokenExpiresAt(idToken);
  if (!exp) return false;
  return exp - SAFETY_WINDOW_SECONDS <= Math.floor(Date.now() / 1000);
}

/** بيرجّع توكن صالح — بيجدد تلقائي لو قرب يخلص أو خلص. */
export async function freshToken(current?: string | null): Promise<string> {
  const session = loadSession();
  const token = current ?? session?.idToken ?? '';
  if (token && !needsRefresh(token)) return token;
  if (!refreshing) {
    refreshing = refreshIdToken()
      .then((next) => {
        updateSessionToken(next);
        return next;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/** بيجدد التوكن بالإكراه (لما السيرفر يقول token expired). */
export async function forceFreshToken(): Promise<string> {
  refreshing = null;
  const next = await refreshIdToken();
  updateSessionToken(next);
  return next;
}
