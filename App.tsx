import React, { useCallback, useState } from 'react';
import { Alert, Platform, StatusBar, useWindowDimensions, View } from 'react-native';
import { HomeScreen } from './ui/screens/HomeScreen';
import { GameScreen } from './ui/screens/GameScreen';
import { colors } from './ui/theme';
import { t } from './ui/strings';
import { loadSession, signInWithGoogle, Session } from './auth/google';

type Route = { name: 'home' } | { name: 'game'; mode: 'local' | 'ai' };

export default function App() {
  const { width } = useWindowDimensions();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [session, setSession] = useState<Session | null>(null);

  React.useEffect(() => {
    loadSession()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      const next = await signInWithGoogle();
      setSession(next);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (Platform.OS === 'web') {
        console.warn(message);
      } else {
        Alert.alert(t.signIn, message);
      }
    }
  }, []);

  const notify = useCallback((title: string, message: string) => {
    if (Platform.OS === 'web') console.warn(`${title}: ${message}`);
    else Alert.alert(title, message);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.night }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.night} />
      {route.name === 'home' ? (
        <HomeScreen
          onLocal={() => setRoute({ name: 'game', mode: 'local' })}
          onAi={() => setRoute({ name: 'game', mode: 'ai' })}
          onOnline={() => notify(t.playOnline, t.onlineSoon)}
          onSignIn={handleSignIn}
          signedInAs={session?.name ?? session?.email ?? null}
        />
      ) : (
        <GameScreen mode={route.mode} width={width} onExit={() => setRoute({ name: 'home' })} />
      )}
    </View>
  );
}
