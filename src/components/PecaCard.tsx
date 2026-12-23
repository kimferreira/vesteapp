import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { AppText } from './ui/AppText';
import { fonteImagem } from '../lib/imagem';
import { ehEsquecida } from '../lib/styling';
import { colors, radius, shadows } from '../theme/tokens';
import type { Peca } from '../types';

interface Props {
  peca: Peca;
  onPress: () => void;
  onToggleFavorita?: () => void;
  compact?: boolean;
}

export function PecaCard({ peca, onPress, onToggleFavorita, compact = false }: Props) {
  const esquecida = ehEsquecida(peca);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}
    >
      <View style={styles.photoBox}>
        <Image
          source={fonteImagem(peca.foto_sem_fundo)}
          style={styles.photo}
          contentFit="contain"
          transition={180}
        />
        {esquecida ? (
          <View style={styles.esquecidaBadge}>
            <AppText variant="label" color={colors.warning} style={{ fontSize: 9 }}>ESQUECIDA</AppText>
          </View>
        ) : null}
        {onToggleFavorita ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleFavorita();
            }}
            hitSlop={10}
            style={styles.heart}
          >
            <Ionicons
              name={peca.favorita ? 'heart' : 'heart-outline'}
              size={17}
              color={peca.favorita ? colors.roseStrong : colors.plumSoft}
            />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.info}>
        <View style={styles.linha}>
          <View style={[styles.colorDot, { backgroundColor: peca.cor_hex }]} />
          <AppText variant="caption" weight="semibold" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
            {peca.categoria}
          </AppText>
        </View>
        <AppText variant="caption" weight="semibold" numberOfLines={2} style={styles.nome}>
          {peca.nome}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.card,
  },
  compact: { borderRadius: radius.sm },
  pressed: { opacity: 0.88 },
  photoBox: {
    aspectRatio: 0.88,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '92%', height: '92%' },
  esquecidaBadge: {
    position: 'absolute',
    left: 6,
    top: 6,
    backgroundColor: '#FFF3E8',
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  heart: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { paddingHorizontal: 10, paddingVertical: 9, gap: 3 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  colorDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  nome: { color: colors.ink },
});
