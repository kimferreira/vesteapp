import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows } from '../../theme/tokens';

const ICONES: Record<string, { normal: keyof typeof Ionicons.glyphMap; ativo: keyof typeof Ionicons.glyphMap }> = {
  index: { normal: 'shirt-outline', ativo: 'shirt' },
  looks: { normal: 'sparkles-outline', ativo: 'sparkles' },
  calendario: { normal: 'calendar-outline', ativo: 'calendar' },
  perfil: { normal: 'person-outline', ativo: 'person' },
};

function icone(name: string, focused: boolean, color: unknown) {
  const par = ICONES[name];
  const cor = typeof color === 'string' ? color : colors.plum;
  return <Ionicons name={focused ? par.ativo : par.normal} size={21} color={cor} />;
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={styles.conteudo}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.plum,
            tabBarInactiveTintColor: colors.muted,
            tabBarStyle: {
              height: 64 + insets.bottom,
              paddingBottom: Math.max(insets.bottom, 8),
              paddingTop: 6,
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              ...shadows.card,
            },
            tabBarLabelStyle: {
              fontFamily: 'PlusJakartaSans_500Medium',
              fontSize: 10,
              marginTop: 2,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{ title: 'Guarda-Roupas', tabBarIcon: ({ focused, color }) => icone('index', focused, color) }}
          />
          <Tabs.Screen
            name="looks"
            options={{ title: 'Looks', tabBarIcon: ({ focused, color }) => icone('looks', focused, color) }}
          />
          <Tabs.Screen
            name="calendario"
            options={{ title: 'Calendário', tabBarIcon: ({ focused, color }) => icone('calendario', focused, color) }}
          />
          <Tabs.Screen
            name="perfil"
            options={{ title: 'Perfil', tabBarIcon: ({ focused, color }) => icone('perfil', focused, color) }}
          />
        </Tabs>

        {/* Botão + central, elevado sobre a barra inferior */}
        <Pressable
          onPress={() => router.push('/nova-peca')}
          style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 20 }, pressed && styles.fabPressed]}
          accessibilityLabel="Catalogar nova peça"
        >
          <Ionicons name="add" size={28} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  conteudo: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -29,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.plum,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.surface,
    zIndex: 20,
    ...shadows.fab,
  },
  fabPressed: { transform: [{ scale: 0.94 }] },
});
