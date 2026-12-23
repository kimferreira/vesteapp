import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, font } from '../../theme/tokens';

export type TextVariant = 'display' | 'title' | 'subtitle' | 'body' | 'caption' | 'label';

const VARIANTS: Record<TextVariant, TextStyle> = {
  display: { fontSize: 30, lineHeight: 36, fontFamily: font.bold, letterSpacing: -0.8 },
  title: { fontSize: 22, lineHeight: 28, fontFamily: font.bold, letterSpacing: -0.5 },
  subtitle: { fontSize: 17, lineHeight: 23, fontFamily: font.semibold },
  body: { fontSize: 14, lineHeight: 20, fontFamily: font.regular },
  caption: { fontSize: 12, lineHeight: 17, fontFamily: font.regular },
  label: { fontSize: 11, lineHeight: 15, fontFamily: font.semibold, letterSpacing: 0.8, textTransform: 'uppercase' },
};

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}

export function AppText({ variant = 'body', color = colors.ink, weight, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[
        { color, ...VARIANTS[variant] },
        weight ? { fontFamily: font[weight] } : null,
        style,
      ]}
    />
  );
}
