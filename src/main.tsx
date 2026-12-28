import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { GameScreen } from '../../src/ui/screens/GameScreen';

function Preview() {
  return (
    <View style={{ flex: 1, minHeight: '100vh' }}>
      <GameScreen mode="local" width={430} onExit={() => undefined} />
    </View>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
