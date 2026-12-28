import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { registerPlayer } from '../net/api';

const SESSION_KEY = 'khufu.session.v1';

export interface Session {
  idToken: string;
  email?: string;
  name?: string;
  playerId?: string;
  schemaName?: string;
}

// The Android OAuth client is created for package com.meebrain3.khufuchess.
const WEB_CLIENT_ID = process.env.KHUFU_WEB_CLIENT_ID ?? '';

let configured = false;
function configure() {
  if (configured || Platform.OS === 'web') return;
  GoogleSignin.configure({
    webClientId: WEB_CLIENT_ID,
    offlineAccess: false,
    scopes: ['profile', 'email'],
  });
  configured = true;
}

export async function signInWithGoogle(): Promise<Session> {
  if (Platform.OS === 'web') {
    throw new Error('دخول جوجل جوه تطبيق الأندرويد. على الويب، سجّل الدخول من التطبيق.');
  }
  configure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const result: any = await GoogleSignin.signIn();
    const idToken = result?.data?.idToken ?? result?.idToken ?? null;
    if (!idToken) throw new Error('جوجل مدّاش توكن');
    const session: Session = {
      idToken,
      email: result?.data?.user?.email ?? undefined,
      name: result?.data?.user?.name ?? undefined,
    };
    const registered = await registerPlayer(idToken);
    session.playerId = registered.playerId;
    session.schemaName = registered.schemaName;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  } catch (error: any) {
    if (error?.code === statusCodes.SIGN_IN_CANCELLED) throw new Error('تم إلغاء الدخول');
    if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('خدمات جوجل بلاي مش متاحة على الجهاز');
    }
    throw new Error(error?.message ?? 'فشل الدخول بجوجل');
  }
}

export async function loadSession(): Promise<Session | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

export async function signOut(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
  if (Platform.OS !== 'web') {
    configure();
    await GoogleSignin.signOut();
  }
}
