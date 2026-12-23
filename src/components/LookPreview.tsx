import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { baseBodyAsset } from '../data/seed';
import { fonteImagem } from '../lib/imagem';
import { ORDEM_CAMADAS } from '../lib/styling';
import { colors, radius } from '../theme/tokens';
import type { Peca, Posicao } from '../types';

const CAMADA: Record<Posicao, { top: string; left: string; width: string; height: string }> = {
  baixo: { top: '40%', left: '21%', width: '58%', height: '38%' },
  vestido: { top: '20%', left: '13%', width: '74%', height: '51%' },
  cima: { top: '20%', left: '18%', width: '64%', height: '23%' },
  calcado: { top: '86%', left: '30%', width: '40%', height: '10%' },
  bolsa: { top: '49%', left: '60%', width: '28%', height: '15%' },
  acessorio: { top: '20%', left: '33%', width: '34%', height: '13%' },
};

interface Props {
  pecas: Peca[];
  fotoBase?: string | number | null;
  fotoMontada?: string | null;
  style?: StyleProp<ViewStyle>;
}

export function LookPreview({ pecas, fotoBase, fotoMontada, style }: Props) {
  const base = fotoBase ?? baseBodyAsset;
  const ordenadas = [...pecas].sort(
    (a, b) => ORDEM_CAMADAS.indexOf(a.posicao) - ORDEM_CAMADAS.indexOf(b.posicao),
  );

  return (
    <View style={[styles.frame, style]}>
      {fotoMontada ? (
        <Image source={fonteImagem(fotoMontada)} style={styles.fill} contentFit="cover" transition={250} />
      ) : (
        <>
          <Image source={fonteImagem(base)} style={styles.fill} contentFit="cover" />
          {ordenadas.map((peca) => (
            <Image
              key={`${peca.id}-${peca.posicao}`}
              source={fonteImagem(peca.foto_sem_fundo)}
              style={[styles.camada, CAMADA[peca.posicao]]}
              contentFit="contain"
              transition={180}
            />
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.lg,
    overflow: 'hidden',
    aspectRatio: 0.62,
  },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  camada: { position: 'absolute' },
});
