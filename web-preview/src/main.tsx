import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { GameScreen } from '../../src/ui/screens/GameScreen';

const MIDGAME = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5';

function Preview() {
  return (
    <View style={{ flex: 1, minHeight: '100vh' }}>
      <GameScreen mode="local" width={430} initialFen={MIDGAME} onExit={() => undefined} />
    </View>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
