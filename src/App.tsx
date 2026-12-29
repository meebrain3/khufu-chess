import React, { useState } from 'react';
import { HomeScreen } from './ui/screens/HomeScreen';
import { GameScreen } from './ui/screens/GameScreen';
import { OnlineScreen } from './ui/screens/OnlineScreen';
import { OnlineGameScreen } from './ui/screens/OnlineGameScreen';

export function App() {
  const [screen, setScreen] = useState<'home' | 'local' | 'ai' | 'online'>('home');
  const [room, setRoom] = useState<{ code: string; token: string; sub: string } | null>(null);

  if (screen === 'online') {
    if (room) {
      return <OnlineGameScreen code={room.code} token={room.token} sub={room.sub} onExit={() => { setRoom(null); setScreen('home'); }} onPlayComputer={() => { setRoom(null); setScreen('ai'); }} />;
    }
    return <OnlineScreen onExit={() => setScreen('home')} onEnter={(next) => setRoom(next)} />;
  }
  if (screen === 'home') {
    return <HomeScreen onStart={(mode) => setScreen(mode)} onOnline={() => setScreen('online')} />;
  }
  return <GameScreen mode={screen} onExit={() => setScreen('home')} />;
}
