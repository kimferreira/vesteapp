import React, { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../../theme/tokens';

interface Props extends TextInputProps {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  trailing?: React.ReactNode;
  containerStyle?: object;
}

export function Input({ label, icon, trailing, containerStyle, style, onFocus, onBlur, ...rest }: Props) {
  const [focado, setFocado] = useState(false);

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? <AppText variant="caption" weight="semibold" color={colors.muted} style={styles.label}>{label}</AppText> : null}
      <View style={[styles.box, focado && styles.boxFocado]}>
        {icon ? (
          <Ionicons name={icon} size={18} color={focado ? colors.plum : colors.muted} style={styles.icon} />
        ) : null}
        <TextInput
          {...rest}
          placeholderTextColor={colors.muted}
          onFocus={(e) => { setFocado(true); onFocus?.(e); }}
          onBlur={(e) => { setFocado(false); onBlur?.(e); }}
          style={[styles.input, style]}
        />
        {trailing}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 7 },
  label: { marginLeft: 2 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  boxFocado: {
    borderColor: colors.plum,
    borderWidth: 1.5,
    backgroundColor: '#FFFEFC',
  },
  icon: { marginRight: 8 },
  input: {
    flex: 1,
    color: colors.ink,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 15,
    paddingVertical: 10,
  },
});
