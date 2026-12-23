import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { LookPreview } from '../../components/LookPreview';
import { useApp } from '../../context/AppContext';
import { addDays, startOfWeek, toISODate, WEEKDAY_SHORT } from '../../lib/dates';
import { calcularEstatisticas } from '../../lib/styling';
import { colors, radius, shadows, spacing } from '../../theme/tokens';
import type { Look } from '../../types';

export default function LooksScreen() {
  const insets = useSafeAreaInsets();
  const { usuaria, pecas, looks, usos, toggleFavoritoLook, registrarUsoLook, removeLook } = useApp();
  const [selecionado, setSelecionado] = useState<Look | null>(null);

  const stats = useMemo(() => calcularEstatisticas(pecas, looks, usos), [pecas, looks, usos]);

  const semana = useMemo(() => {
    const inicio = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const data = toISODate(addDays(inicio, i));
      const uso = usos.find((u) => u.data === data);
      const look = uso ? looks.find((l) => l.id === uso.look_id) : undefined;
      return { data, dia: WEEKDAY_SHORT[i], numero: addDays(inicio, i).getDate(), look, planejado: uso?.planejado };
    });
  }, [usos, looks]);

  const pecasPorId = useMemo(() => new Map(pecas.map((p) => [p.id, p])), [pecas]);
  const pecasDoLook = (look: Look) =>
    look.camadas.map((c) => pecasPorId.get(c.peca_id)).filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
        <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
          <View>
            <AppText variant="caption" weight="semibold" color={colors.plumSoft}>SEU ESTILO</AppText>
            <AppText variant="display">Meus Looks</AppText>
          </View>
          <Pressable onPress={() => router.push('/criar-look')} style={styles.headerBtn}>
            <Ionicons name="add" size={22} color={colors.white} />
          </Pressable>
        </View>

        {/* Estatística */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <AppText variant="title" color={colors.white}>{stats.percentualUsado}%</AppText>
            <AppText variant="caption" color={colors.rose}>do guarda-roupas usado no mês</AppText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <AppText variant="title" color={colors.white}>{stats.esquecidas.length}</AppText>
            <AppText variant="caption" color={colors.rose}>peças esquecidas</AppText>
          </View>
        </View>

        {/* Faixa da semana */}
        <AppText variant="label" color={colors.muted} style={styles.sectionLabel}>ESTA SEMANA</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: 8 }}>
          {semana.map((dia) => (
            <Pressable
              key={dia.data}
              onPress={() => dia.look ? setSelecionado(dia.look) : router.push('/criar-look')}
              style={[styles.diaCard, dia.data === toISODate(new Date()) && styles.diaHoje]}
            >
              <AppText variant="label" color={colors.muted} style={{ fontSize: 9 }}>{dia.dia}</AppText>
              <AppText variant="subtitle" style={{ marginVertical: 2 }}>{dia.numero}</AppText>
              {dia.look ? (
                <LookPreview
                  pecas={pecasDoLook(dia.look)}
                  fotoBase={usuaria.foto_base}
                  fotoMontada={dia.look.foto_montada}
                  style={styles.miniatura}
                />
              ) : (
                <View style={styles.miniaturaVazia}>
                  <Ionicons name="add" size={18} color={colors.plumFaint} />
                </View>
              )}
              {dia.planejado ? <View style={styles.planejadoDot} /> : null}
            </Pressable>
          ))}
        </ScrollView>

        {/* Grade de looks */}
        <View style={styles.gridHeader}>
          <AppText variant="subtitle">Looks salvos</AppText>
          <AppText variant="caption" color={colors.muted}>{looks.length}</AppText>
        </View>

        {looks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="sparkles-outline" size={36} color={colors.plumFaint} />
            <AppText variant="subtitle" style={{ marginTop: 10 }}>Nenhum look salvo</AppText>
            <Button label="Criar meu primeiro look" onPress={() => router.push('/criar-look')} style={{ marginTop: 16 }} />
          </View>
        ) : (
          <FlatList
            data={looks}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 12 }}
            contentContainerStyle={{ gap: 12, paddingHorizontal: spacing.xl }}
            renderItem={({ item }) => (
              <View style={styles.lookCard}>
                <Pressable onPress={() => setSelecionado(item)}>
                  <LookPreview
                    pecas={pecasDoLook(item)}
                    fotoBase={usuaria.foto_base}
                    fotoMontada={item.foto_montada}
                    style={styles.lookThumb}
                  />
                </Pressable>
                <Pressable
                  onPress={() => toggleFavoritoLook(item.id)}
                  hitSlop={10}
                  style={styles.favBtn}
                >
                  <Ionicons
                    name={item.favorito ? 'heart' : 'heart-outline'}
                    size={17}
                    color={item.favorito ? colors.roseStrong : colors.plumSoft}
                  />
                </Pressable>
                <View style={styles.lookInfo}>
                  <AppText variant="caption" weight="semibold" numberOfLines={1}>{item.nome}</AppText>
                  <View style={styles.tagRow}>
                    <View style={styles.tag}>
                      <AppText variant="label" color={colors.plumSoft} style={{ fontSize: 9 }}>{item.ocasiao}</AppText>
                    </View>
                    <AppText variant="caption" color={colors.muted}>{item.camadas.length} peças</AppText>
                  </View>
                </View>
              </View>
            )}
          />
        )}
      </ScrollView>

      <ModalSheet
        visible={Boolean(selecionado)}
        title={selecionado?.nome ?? ''}
        onClose={() => setSelecionado(null)}
      >
        {selecionado ? (
          <View>
            <LookPreview
              pecas={pecasDoLook(selecionado)}
              fotoBase={usuaria.foto_base}
              fotoMontada={selecionado.foto_montada}
              style={{ width: 220, alignSelf: 'center', marginBottom: 18 }}
            />
            <AppText variant="caption" color={colors.muted} style={{ marginBottom: 14 }}>
              {selecionado.ocasiao} · {pecasDoLook(selecionado).map((p) => p.nome).join(', ')}
            </AppText>
            <Button
              label="Usar hoje"
              onPress={() => {
                registrarUsoLook(selecionado.id);
                setSelecionado(null);
              }}
              fullWidth
            />
            <Button
              label="Planejar para outro dia"
              variant="soft"
              onPress={() => {
                const id = selecionado.id;
                setSelecionado(null);
                router.push({ pathname: '/calendario', params: { lookId: id } });
              }}
              style={{ marginTop: 8 }}
              fullWidth
            />
            <Button
              label="Excluir look"
              variant="ghost"
              onPress={() => {
                removeLook(selecionado.id);
                setSelecionado(null);
              }}
              style={{ marginTop: 8 }}
              fullWidth
            />
          </View>
        ) : null}
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingBottom: 18,
  },
  headerBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center',
    ...shadows.fab,
  },
  statsCard: {
    flexDirection: 'row', marginHorizontal: spacing.xl,
    backgroundColor: colors.plum, borderRadius: radius.lg,
    padding: 18, alignItems: 'center',
  },
  statItem: { flex: 1, gap: 2 },
  statDivider: { width: 1, height: 52, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 14 },
  sectionLabel: { marginHorizontal: spacing.xl, marginTop: 22, marginBottom: 10 },
  diaCard: {
    width: 72, alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 4,
    borderWidth: 1, borderColor: colors.border,
  },
  diaHoje: { borderColor: colors.plum, borderWidth: 2 },
  miniatura: { width: 56, marginTop: 4 },
  miniaturaVazia: {
    width: 56, aspectRatio: 0.62, marginTop: 4,
    borderRadius: radius.sm, backgroundColor: colors.surfaceSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  planejadoDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: colors.roseStrong, marginTop: 4,
  },
  gridHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.xl, marginTop: 22, marginBottom: 12,
  },
  lookCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: radius.md,
    overflow: 'hidden', paddingBottom: 10, ...shadows.card,
  },
  lookThumb: { width: '100%' },
  favBtn: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center',
  },
  lookInfo: { paddingHorizontal: 10, paddingTop: 8 },
  tagRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5 },
  tag: { backgroundColor: colors.surfaceTint, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  empty: { alignItems: 'center', paddingVertical: 40 },
});
