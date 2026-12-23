import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { fonteImagem } from '../lib/imagem';
import { radius } from '../theme/tokens';

const base = require('../../assets/demo/base-body.png');
const vestido = require('../../assets/demo/vestido-midi-ameixa.png');
const bolsa = require('../../assets/demo/bolsa-ameixa.png');
const colar = require('../../assets/demo/colar-dourado.png');

/** Retrato editorial do provador: as peças do próprio guarda-roupas como protagonistas. */
export function LoginArtwork({ large = false }: { large?: boolean }) {
  return (
    <View style={[styles.wrap, large && styles.wrapLarge]}>
      <View style={[styles.halo, large && styles.haloLarge]} />
      <View style={[styles.frame, large && styles.frameLarge]}>
        <Image source={fonteImagem(base)} style={styles.fill} contentFit="cover" />
        <Image source={fonteImagem(vestido)} style={styles.vestido} contentFit="contain" />
        <Image source={fonteImagem(colar)} style={styles.colar} contentFit="contain" />
        <Image source={fonteImagem(bolsa)} style={styles.bolsa} contentFit="contain" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 128,
    height: 186,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapLarge: {
    width: 250,
    height: 362,
  },
  halo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(243, 215, 222, 0.14)',
    top: 12,
    right: -18,
  },
  haloLarge: {
    width: 290,
    height: 290,
    borderRadius: 145,
    top: 16,
    right: -40,
  },
  frame: {
    width: 116,
    height: 176,
    borderRadius: radius.md,
    backgroundColor: '#F5EFE8',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  frameLarge: {
    width: 226,
    height: 344,
    borderRadius: radius.lg,
  },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  vestido: { position: 'absolute', top: '20%', left: '13%', width: '74%', height: '51%' },
  colar: { position: 'absolute', top: '20%', left: '33%', width: '34%', height: '13%' },
  bolsa: { position: 'absolute', top: '49%', left: '60%', width: '28%', height: '15%' },
});
