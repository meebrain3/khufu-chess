import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PieceGlyph } from '../pieces';
import { colors } from '../theme';
import { t } from '../strings';

export interface HomeScreenProps {
  onLocal: () => void;
  onAi: () => void;
  onOnline: () => void;
  onSignIn: () => void;
  signedInAs?: string | null;
}

export function HomeScreen({ onLocal, onAi, onOnline, onSignIn, signedInAs }: HomeScreenProps) {
  return (
    <View style={styles.root}>
      <View style={styles.crest}>
        <PieceGlyph type="k" color="w" size={96} />
      </View>
      <Text style={styles.title}>{t.appName}</Text>
      <Text style={styles.tagline}>{t.tagline}</Text>

      <View style={styles.menu}>
        <Pressable style={[styles.menuItem, styles.primary]} onPress={onLocal}>
          <Text style={styles.primaryText}>{t.playLocal}</Text>
        </Pressable>
        <Pressable style={styles.menuItem} onPress={onAi}>
          <Text style={styles.menuText}>{t.playAi}</Text>
        </Pressable>
        <Pressable style={styles.menuItem} onPress={onOnline}>
          <Text style={styles.menuText}>{t.playOnline}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.signIn} onPress={onSignIn}>
        <Text style={styles.signInText}>{signedInAs ? signedInAs : t.signIn}</Text>
      </Pressable>

      <Text style={styles.footnote}>القواعد زي الشطرنج المعروف — والقطع فرعونية</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night, alignItems: 'center', justifyContent: 'center', padding: 24 },
  crest: {
    width: 140, height: 140, borderRadius: 70, borderWidth: 3, borderColor: colors.goldDim,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.stone, marginBottom: 18,
  },
  title: { color: colors.gold, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  tagline: { color: colors.muted, fontSize: 13, marginTop: 6, marginBottom: 26, textAlign: 'center' },
  menu: { width: '100%', maxWidth: 420, gap: 12 },
  menuItem: { borderWidth: 1, borderColor: colors.goldDim, borderRadius: 12, paddingVertical: 14, alignItems: 'center', backgroundColor: colors.stone },
  primary: { backgroundColor: colors.goldDim, borderColor: colors.gold },
  menuText: { color: colors.papyrus, fontSize: 15, fontWeight: '700' },
  primaryText: { color: colors.papyrus, fontSize: 15, fontWeight: '900' },
  signIn: { marginTop: 22, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, borderWidth: 1, borderColor: colors.turquoise },
  signInText: { color: colors.turquoise, fontSize: 13, fontWeight: '700' },
  footnote: { color: colors.goldDim, fontSize: 11, marginTop: 24, textAlign: 'center' },
});
