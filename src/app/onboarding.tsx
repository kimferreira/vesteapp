import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { useApp } from '../context/AppContext';
import { fonteImagem } from '../lib/imagem';
import { colors, radius, spacing } from '../theme/tokens';

const PASSOS = [
  {
    icon: 'sparkles' as keyof typeof Ionicons.glyphMap,
    titulo: 'Seu guarda-roupas, do seu jeito',
    texto: 'Fotografe as peças que você já tem, monte looks provando na sua própria foto e descubra combinações novas sem comprar nada.',
  },
  {
    icon: 'person-outline' as keyof typeof Ionicons.glyphMap,
    titulo: 'Uma foto sua de corpo inteiro',
    texto: 'Ela é cadastrada uma única vez e vira o seu provador. Depois é só escolher as peças e ver o look montado em você.',
  },
  {
    icon: 'shirt-outline' as keyof typeof Ionicons.glyphMap,
    titulo: 'Catalogue suas primeiras peças',
    texto: 'Comece com 5 peças: uma blusa, uma calça, um vestido, um calçado e uma bolsa. O app sugere categoria, cor e ocasião.',
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { usuaria, pecas, updateUsuaria } = useApp();
  const [passo, setPasso] = useState(0);

  async function escolherFoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [9, 16],
    });
    if (!res.canceled) updateUsuaria({ foto_base: res.assets[0].uri });
  }

  const atual = PASSOS[passo];

  function finalizar() {
    updateUsuaria({ onboarding_concluido: true });
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => (passo > 0 ? setPasso(passo - 1) : router.back())} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={21} color={colors.plum} />
        </Pressable>
        <View style={styles.progress}>
          {PASSOS.map((_, i) => (
            <View key={i} style={[styles.progressDot, i <= passo && styles.progressAtivo]} />
          ))}
        </View>
        <Pressable onPress={finalizar} hitSlop={10}>
          <AppText variant="caption" weight="semibold" color={colors.plumSoft}>Pular</AppText>
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.illustration}>
          <View style={styles.circle}>
            <Ionicons name={atual.icon} size={54} color={colors.plum} />
          </View>
          {passo === 1 ? (
            <Pressable onPress={escolherFoto} style={styles.fotoPreview}>
              {usuaria.foto_base ? (
                <Image
                  source={fonteImagem(usuaria.foto_base)}
                  style={styles.fotoImg}
                  contentFit="cover"
                />
              ) : (
                <Ionicons name="camera-outline" size={28} color={colors.plumSoft} />
              )}
              <View style={styles.fotoBadge}>
                <Ionicons name="camera" size={13} color={colors.white} />
              </View>
            </Pressable>
          ) : null}
        </View>

        <AppText variant="display" style={{ textAlign: 'center' }}>{atual.titulo}</AppText>
        <AppText variant="body" color={colors.muted} style={{ textAlign: 'center', marginTop: 12, lineHeight: 22 }}>
          {atual.texto}
        </AppText>

        {passo === 2 ? (
          <View style={styles.checklist}>
            <AppText variant="caption" weight="semibold" color={colors.plumSoft}>
              {pecas.length} peças no guarda-roupas
            </AppText>
            <Button
              label="Catalogar uma peça agora"
              variant="soft"
              onPress={() => router.push('/nova-peca')}
              style={{ marginTop: 10 }}
              fullWidth
            />
          </View>
        ) : null}
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        {passo === 1 ? (
          <Button label="Escolher foto da galeria" variant="soft" onPress={escolherFoto} fullWidth style={{ marginBottom: 8 }} />
        ) : null}
        <Button
          label={passo === 0 ? 'Começar' : passo === 1 ? 'Continuar' : 'Ir para meu guarda-roupas'}
          onPress={() => (passo < 2 ? setPasso(passo + 1) : finalizar())}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingBottom: 10,
  },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  progress: { flexDirection: 'row', gap: 6 },
  progressDot: { width: 24, height: 5, borderRadius: 3, backgroundColor: colors.plumFaint },
  progressAtivo: { backgroundColor: colors.plum },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  illustration: { alignItems: 'center', marginBottom: 28 },
  circle: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: colors.rose, alignItems: 'center', justifyContent: 'center',
  },
  fotoPreview: {
    width: 90, height: 130, borderRadius: radius.md, marginTop: -30,
    backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.white,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
  },
  fotoImg: { width: '100%', height: '100%' },
  fotoBadge: {
    position: 'absolute', bottom: 6, right: 6,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center',
  },
  checklist: {
    marginTop: 28, backgroundColor: colors.surface,
    borderRadius: radius.lg, padding: 16, alignItems: 'center',
  },
  footer: { paddingHorizontal: spacing.xl, paddingTop: 10 },
});
