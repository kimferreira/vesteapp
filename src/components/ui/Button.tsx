import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import { AppText } from './AppText';
import { colors, radius, shadows, spacing } from '../../theme/tokens';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: 'primary' | 'soft' | 'outline' | 'ghost' | 'rose';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  trailing,
  style,
  fullWidth,
  disabled,
  ...rest
}: Props) {
  const bg = {
    primary: colors.plum,
    soft: colors.plumFaint,
    outline: colors.surface,
    ghost: 'transparent',
    rose: colors.rose,
  }[variant];
  const fg = {
    primary: colors.white,
    soft: colors.plum,
    outline: colors.plum,
    ghost: colors.plum,
    rose: colors.plumDark,
  }[variant];

  const paddingV = { sm: 8, md: 12, lg: 15 }[size];

  return (
    <Pressable
      {...rest}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          paddingVertical: paddingV,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.48 : pressed ? 0.88 : 1,
          transform: pressed ? [{ scale: 0.985 }] : undefined,
        },
        variant === 'primary' && !disabled && shadows.fab,
        fullWidth && styles.full,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={fg} /> : icon}
        <AppText variant="body" weight="semibold" color={fg} style={styles.label}>
          {label}
        </AppText>
        {trailing}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  full: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { textAlign: 'center' },
});
