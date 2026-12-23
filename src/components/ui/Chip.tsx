import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../../theme/tokens';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  dot?: string;
  small?: boolean;
}

export function Chip({ label, selected = false, onPress, dot, small = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        small && styles.small,
        selected ? styles.selected : styles.unselected,
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <AppText
        variant="caption"
        weight={selected ? 'semibold' : 'medium'}
        color={selected ? colors.white : colors.plum}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="subtitle">{title}</AppText>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText variant="caption" weight="semibold" color={colors.plumSoft}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginRight: 8,
    borderWidth: 1,
  },
  small: { paddingVertical: 6, paddingHorizontal: 12 },
  selected: { backgroundColor: colors.plum, borderColor: colors.plum },
  unselected: { backgroundColor: colors.surface, borderColor: colors.border },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
});
