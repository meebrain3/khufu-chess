// الدخول بحساب جوجل.
// الخطة: توكن Google Identity Services في الـWebView، والـclient id بييجي من
// متغير البناء VITE_GOOGLE_CLIENT_ID (عميل Web مصرّح له أصل https://localhost
// بتاع Capacitor). لما الـclient id يوصل، الدالة دي بتشتغل زي ما هي.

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

/** بيفتح نافذة جوجل ويرجّع التوكن وبيانات اللاعب. */
export async function signInWithGoogle(): Promise<GoogleProfile> {
  await loadGis();
  const id = window.google?.accounts?.id;
  if (!id) throw new Error('خدمة دخول جوجل مش متاحة');
  return new Promise<GoogleProfile>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) reject(new Error('الدخول بجوجل ما خلصش — جرّب تاني'));
    }, 90_000);
    id.initialize({
      client_id: clientId(),
      callback: (response) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (!response.credential) {
          reject(new Error('جوجل ما رجّعش توكن'));
          return;
        }
        try {
          const info = decodeIdToken(response.credential);
          resolve({ idToken: response.credential, ...info });
        } catch (error) {
          reject(error as Error);
        }
      },
    });
    id.prompt();
  });
}
