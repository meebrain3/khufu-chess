import React, { useState } from 'react';
import { HomeScreen } from './ui/screens/HomeScreen';
import { GameScreen } from './ui/screens/GameScreen';

export function App() {
  const [screen, setScreen] = useState<'home' | 'local' | 'ai'>('home');
  if (screen === 'home') {
    return <HomeScreen onStart={(mode) => setScreen(mode)} />;
  }
  return <GameScreen mode={screen} onExit={() => setScreen('home')} />;
}
