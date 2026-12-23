import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AppProvider } from '../context/AppContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { colors } from '../theme/tokens';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.plum} />
      </View>
    );
  }

  return (
    <AuthProvider>
      <AppProvider>
        <Navegacao />
      </AppProvider>
    </AuthProvider>
  );
}

function Navegacao() {
  const { session, pronta, configurada } = useAuth();

  if (!pronta) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.plum} />
      </View>
    );
  }

  const autenticada = !configurada || Boolean(session);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!autenticada}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={autenticada}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="nova-peca" options={{ presentation: 'modal' }} />
          <Stack.Screen name="criar-look" />
          <Stack.Screen name="peca/[id]" />
          <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
});
