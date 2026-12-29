// جلسة اللاعب: تخزين آمن-نسبيًا لتوكن جوجل واسم اللاعب على الجهاز.
// التوكن ده اللي بيتبعت للـWorker في كل طلب (Authorization: Bearer).

const KEY = 'khufu.session.v1';

export interface Session {
  idToken: string;
  email: string | null;
  name: string | null;
  playerId?: string;
  schemaName?: string;
}

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadSession(): Session | null {
  const s = store();
  if (!s) return null;
  const raw = s.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Session;
    return parsed?.idToken ? parsed : null;
  } catch {
    return null;
  }
}

export function updateSessionToken(idToken: string): Session | null {
  const current = loadSession();
  if (!current) return null;
  const next = { ...current, idToken };
  saveSession(next);
  return next;
}

export function saveSession(session: Session): void {
  store()?.setItem(KEY, JSON.stringify(session));
}

export function clearSession(): void {
  store()?.removeItem(KEY);
}

/** الاسم اللي بيتعرض للخصم — بنستخدم أول جزء من اسم جوجل لو المستخدم مسمّاش. */
export function displayName(session: Session | null): string | null {
  if (!session) return null;
  const name = (session.name ?? '').trim();
  if (name) return name;
  const email = session.email ?? '';
  return email ? email.split('@')[0] : null;
}
