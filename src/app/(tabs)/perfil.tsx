import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { Input } from '../../components/ui/Input';
import { useApp, COTA_MENSAL } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { fonteImagem } from '../../lib/imagem';
import { colors, radius, shadows, spacing } from '../../theme/tokens';

const ESTILOS = ['Elegante e minimalista', 'Casual chic', 'Romântico', 'Clássico', 'Criativo', 'Esportivo'];

export default function PerfilScreen() {
  const insets = useSafeAreaInsets();
  const { usuaria, pecas, looks, updateUsuaria, montagensRestantes, resetarDemo, nuvemAtiva, sincronizando } = useApp();
  const { session, sair } = useAuth();
  const [salvo, setSalvo] = useState(false);

  const medidas = usuaria.medidas ?? {};

  async function trocarFotoBase() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [9, 16],
    });
    if (!res.canceled) updateUsuaria({ foto_base: res.assets[0].uri });
  }

  function salvarMedida(campo: keyof NonNullable<typeof usuaria.medidas>, valor: string) {
    updateUsuaria({ medidas: { ...medidas, [campo]: valor } });
    setSalvo(true);
  }

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
        <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
          <AppText variant="caption" weight="semibold" color={colors.plumSoft}>SUA CONTA</AppText>
          <AppText variant="display">Perfil</AppText>
        </View>

        {/* Foto base do provador */}
        <View style={styles.baseCard}>
          <Pressable onPress={trocarFotoBase} style={styles.basePhoto}>
            {usuaria.foto_base ? (
              <Image
                source={fonteImagem(usuaria.foto_base)}
                style={styles.baseImg}
                contentFit="cover"
              />
            ) : (
              <Ionicons name="person-outline" size={36} color={colors.plumSoft} />
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color={colors.white} />
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle">Foto do provador</AppText>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 4 }}>
              Uma foto sua de corpo inteiro, cadastrada uma única vez. É nela que as peças são vestidas.
            </AppText>
            <Button
              label="Trocar foto"
              variant="soft"
              size="sm"
              onPress={trocarFotoBase}
              style={{ marginTop: 12, alignSelf: 'flex-start' }}
            />
          </View>
        </View>

        {/* Conta e sincronização */}
        <View style={styles.card}>
          <View style={styles.contaRow}>
            <View style={{ flex: 1 }}>
              <AppText variant="label" color={colors.muted}>SUA CONTA</AppText>
              <AppText variant="body" weight="semibold" style={{ marginTop: 4 }}>
                {session?.user.email ?? 'Modo local (sem conta)'}
              </AppText>
              <AppText variant="caption" color={sincronizando ? colors.plumSoft : colors.success} style={{ marginTop: 2 }}>
                {sincronizando
                  ? 'Salvando alterações na nuvem...'
                  : nuvemAtiva
                    ? 'Peças, looks e fotos sincronizados'
                    : 'Dados salvos apenas neste dispositivo'}
              </AppText>
            </View>
            {nuvemAtiva ? (
              <Pressable onPress={() => void sair()} hitSlop={8} style={styles.sairBtn}>
                <Ionicons name="log-out-outline" size={18} color={colors.plum} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Dados */}
        <View style={styles.card}>
          <AppText variant="label" color={colors.muted} style={{ marginBottom: 12 }}>SEUS DADOS</AppText>
          <Input label="Nome" value={usuaria.nome} onChangeText={(nome) => updateUsuaria({ nome })} />
          <Input label="Cidade (para o clima)" value={usuaria.cidade} onChangeText={(cidade) => updateUsuaria({ cidade })} />
          <AppText variant="label" color={colors.muted} style={{ marginTop: 18, marginBottom: 10 }}>ESTILO PREFERIDO</AppText>
          <View style={styles.chipsWrap}>
            {ESTILOS.map((e) => (
              <Chip key={e} label={e} small selected={usuaria.estilo === e} onPress={() => updateUsuaria({ estilo: e })} />
            ))}
          </View>
        </View>

        {/* Medidas opcionais */}
        <View style={styles.card}>
          <AppText variant="label" color={colors.muted} style={{ marginBottom: 4 }}>MEDIDAS (OPCIONAL)</AppText>
          <AppText variant="caption" color={colors.muted} style={{ marginBottom: 12 }}>
            Ajudam a ajustar o caimento no provador virtual.
          </AppText>
          <View style={styles.twoCols}>
            <Input label="Altura (cm)" placeholder="165" keyboardType="numeric" value={medidas.altura ?? ''} onChangeText={(v) => salvarMedida('altura', v)} />
            <Input label="Busto (cm)" placeholder="92" keyboardType="numeric" value={medidas.busto ?? ''} onChangeText={(v) => salvarMedida('busto', v)} />
          </View>
          <View style={styles.twoCols}>
            <Input label="Cintura (cm)" placeholder="72" keyboardType="numeric" value={medidas.cintura ?? ''} onChangeText={(v) => salvarMedida('cintura', v)} />
            <Input label="Quadril (cm)" placeholder="100" keyboardType="numeric" value={medidas.quadril ?? ''} onChangeText={(v) => salvarMedida('quadril', v)} />
          </View>
          {salvo ? <AppText variant="caption" color={colors.success} style={{ marginTop: 8 }}>Medidas salvas</AppText> : null}
        </View>

        {/* Plano e cota */}
        <View style={styles.planoCard}>
          <View style={styles.planoTop}>
            <View>
              <AppText variant="label" color={colors.rose}>SEU PLANO</AppText>
              <AppText variant="title" color={colors.white} style={{ marginTop: 4 }}>
                {usuaria.plano === 'premium' ? 'Veste Premium' : 'Veste Gratuito'}
              </AppText>
            </View>
            <Ionicons name="sparkles" size={24} color={colors.rose} />
          </View>
          <AppText variant="caption" color={colors.rose} style={{ marginTop: 10 }}>
            {montagensRestantes} de {COTA_MENSAL[usuaria.plano]} montagens com IA disponíveis neste mês
          </AppText>
          <View style={styles.progressBg}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(4, (montagensRestantes / COTA_MENSAL[usuaria.plano]) * 100)}%` },
              ]}
            />
          </View>
          {usuaria.plano === 'gratuito' ? (
            <Button
              label="Conhecer o Premium"
              variant="rose"
              size="sm"
              onPress={() => Alert.alert(
                'Veste Premium',
                'Cota generosa de montagens com IA, sugestões avançadas, mala de viagem e lista de desejos. O pagamento e a assinatura serão conectados ao seu serviço de checkout.',
              )}
              style={{ marginTop: 14, alignSelf: 'flex-start' }}
            />
          ) : null}
        </View>

        {/* Resumo e ações */}
        <View style={styles.card}>
          <View style={styles.resumoRow}>
            <View style={styles.resumoItem}>
              <AppText variant="title">{pecas.length}</AppText>
              <AppText variant="caption" color={colors.muted}>peças</AppText>
            </View>
            <View style={styles.resumoItem}>
              <AppText variant="title">{looks.length}</AppText>
              <AppText variant="caption" color={colors.muted}>looks</AppText>
            </View>
          </View>
          <Button label="Refazer tutorial rápido" variant="soft" onPress={() => router.push('/onboarding')} style={{ marginTop: 16 }} />
          {!nuvemAtiva ? (
            <Button
              label="Restaurar dados de demonstração"
              variant="ghost"
              onPress={() =>
                Alert.alert('Restaurar demonstração?', 'Suas peças e looks atuais serão substituídos pelos dados de exemplo.', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Restaurar', style: 'destructive', onPress: () => { void resetarDemo(); } },
                ])
              }
              style={{ marginTop: 6 }}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.xl, paddingBottom: 18 },
  baseCard: {
    flexDirection: 'row', gap: 14, marginHorizontal: spacing.xl,
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14,
    ...shadows.card,
  },
  basePhoto: {
    width: 96, height: 140, borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft, overflow: 'hidden',
  },
  baseImg: { width: '100%', height: '100%' },
  cameraBadge: {
    position: 'absolute', right: 6, bottom: 6,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center',
  },
  card: {
    marginHorizontal: spacing.xl, marginTop: 16,
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16,
    ...shadows.card,
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  twoCols: { flexDirection: 'row', gap: 10, marginTop: 12 },
  planoCard: {
    marginHorizontal: spacing.xl, marginTop: 16,
    backgroundColor: colors.plum, borderRadius: radius.lg, padding: 18,
  },
  planoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressBg: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 12 },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.roseStrong },
  resumoRow: { flexDirection: 'row', gap: 30 },
  resumoItem: { gap: 2 },
  contaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sairBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: colors.surfaceTint, alignItems: 'center', justifyContent: 'center',
  },
});
