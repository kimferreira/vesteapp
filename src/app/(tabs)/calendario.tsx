import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { LookPreview } from '../../components/LookPreview';
import { useApp } from '../../context/AppContext';
import { addDays, formatLongDate, formatShortDate, toISODate, WEEKDAY_SHORT, startOfWeek } from '../../lib/dates';
import { calcularEstatisticas, diasSemUso } from '../../lib/styling';
import { colors, radius, shadows, spacing } from '../../theme/tokens';
import type { Look } from '../../types';

export default function CalendarioScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ lookId?: string }>();
  const { usuaria, pecas, looks, usos, registrarUsoLook, removerUso } = useApp();

  const [semanaOffset, setSemanaOffset] = useState(0);
  const [planejamentoAberto, setPlanejamentoAberto] = useState(Boolean(params.lookId));
  const [lookEscolhido, setLookEscolhido] = useState<string | null>(params.lookId ?? null);
  const [dataEscolhida, setDataEscolhida] = useState(toISODate(addDays(new Date(), 1)));

  const stats = useMemo(() => calcularEstatisticas(pecas, looks, usos), [pecas, looks, usos]);
  const pecasPorId = useMemo(() => new Map(pecas.map((p) => [p.id, p])), [pecas]);
  const pecasDoLook = (look: Look) =>
    look.camadas.map((c) => pecasPorId.get(c.peca_id)).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const dias = useMemo(() => {
    const inicio = addDays(startOfWeek(new Date()), semanaOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const data = toISODate(addDays(inicio, i));
      const uso = usos.find((u) => u.data === data);
      const look = uso ? looks.find((l) => l.id === uso.look_id) : undefined;
      return { data, dia: WEEKDAY_SHORT[i], numero: addDays(inicio, i).getDate(), uso, look };
    });
  }, [usos, looks, semanaOffset]);

  const proximos = useMemo(
    () => usos.filter((u) => u.planejado && u.data >= toISODate(new Date())).sort((a, b) => a.data.localeCompare(b.data)),
    [usos],
  );

  const datasSugeridas = useMemo(
    () => Array.from({ length: 7 }, (_, i) => toISODate(addDays(new Date(), i))),
    [],
  );

  function confirmarPlanejamento() {
    if (!lookEscolhido) return;
    registrarUsoLook(lookEscolhido, dataEscolhida, true);
    setPlanejamentoAberto(false);
  }

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
        <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
          <View>
            <AppText variant="caption" weight="semibold" color={colors.plumSoft}>SEUS DIAS</AppText>
            <AppText variant="display">Calendário</AppText>
          </View>
          <Pressable onPress={() => setPlanejamentoAberto(true)} style={styles.headerBtn}>
            <Ionicons name="calendar-outline" size={20} color={colors.plum} />
          </Pressable>
        </View>

        {/* Semana navegável */}
        <View style={styles.weekHeader}>
          <Pressable onPress={() => setSemanaOffset((n) => n - 1)} hitSlop={10}>
            <Ionicons name="chevron-back" size={20} color={colors.plum} />
          </Pressable>
          <AppText variant="caption" weight="semibold" color={colors.plum}>
            {formatShortDate(dias[0].data)} – {formatShortDate(dias[6].data)}
          </AppText>
          <Pressable onPress={() => setSemanaOffset((n) => n + 1)} hitSlop={10}>
            <Ionicons name="chevron-forward" size={20} color={colors.plum} />
          </Pressable>
        </View>
        <View style={styles.weekRow}>
          {dias.map((dia) => (
            <Pressable
              key={dia.data}
              onPress={() => dia.look ? setLookEscolhido(dia.look.id) : setPlanejamentoAberto(true)}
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
                  <Ionicons name="add" size={16} color={colors.plumFaint} />
                </View>
              )}
            </Pressable>
          ))}
        </View>

        {/* Planejados */}
        <View style={styles.section}>
          <AppText variant="subtitle">Planejados</AppText>
          <Button label="Planejar" variant="soft" size="sm" onPress={() => setPlanejamentoAberto(true)} />
        </View>
        {proximos.length === 0 ? (
          <View style={styles.emptySmall}>
            <AppText variant="caption" color={colors.muted}>
              Nenhum look planejado. Combine a agenda do fim de semana agora.
            </AppText>
          </View>
        ) : (
          proximos.map((uso) => {
            const look = looks.find((l) => l.id === uso.look_id);
            if (!look) return null;
            return (
              <View key={uso.id} style={styles.planejadoCard}>
                <LookPreview
                  pecas={pecasDoLook(look)}
                  fotoBase={usuaria.foto_base}
                  fotoMontada={look.foto_montada}
                  style={styles.planejadoThumb}
                />
                <View style={{ flex: 1 }}>
                  <AppText variant="label" color={colors.plumSoft}>{formatLongDate(uso.data)}</AppText>
                  <AppText variant="subtitle" style={{ marginTop: 2 }}>{look.nome}</AppText>
                  <AppText variant="caption" color={colors.muted}>{look.camadas.length} peças</AppText>
                </View>
                <Pressable onPress={() => removerUso(uso.id)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={18} color={colors.muted} />
                </Pressable>
              </View>
            );
          })
        )}

        {/* Estatísticas e peças esquecidas */}
        <View style={styles.statsCard}>
          <AppText variant="label" color={colors.rose}>APROVEITAMENTO DO MÊS</AppText>
          <AppText variant="display" color={colors.white} style={{ marginTop: 6 }}>
            {stats.percentualUsado}%
          </AppText>
          <AppText variant="caption" color={colors.rose}>
            {stats.pecasUsadasNoMes} de {stats.totalPecas} peças usadas · {stats.usosNoMes} dias de look
          </AppText>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${Math.max(4, stats.percentualUsado)}%` }]} />
          </View>
        </View>

        {stats.esquecidas.length > 0 ? (
          <View style={{ marginTop: 22 }}>
            <AppText variant="subtitle" style={{ marginBottom: 10 }}>Peças esquecidas</AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: 10 }}>
              {stats.esquecidas.slice(0, 6).map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => router.push({ pathname: '/peca/[id]', params: { id: p.id } })}
                  style={styles.esquecidaCard}
                >
                  <Ionicons name="time-outline" size={14} color={colors.warning} />
                  <AppText variant="caption" weight="semibold" numberOfLines={2} style={{ marginTop: 4 }}>
                    {p.nome}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {p.ultimo_uso ? `${diasSemUso(p)} dias sem uso` : 'Nunca usada'}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      <ModalSheet
        visible={planejamentoAberto}
        title="Planejar um look"
        onClose={() => setPlanejamentoAberto(false)}
        footer={<Button label="Salvar na agenda" onPress={confirmarPlanejamento} disabled={!lookEscolhido} fullWidth />}
      >
        <AppText variant="label" color={colors.muted} style={{ marginBottom: 10 }}>QUAL DIA?</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }} contentContainerStyle={{ paddingRight: spacing.xl }}>
          {datasSugeridas.map((d) => (
            <Chip
              key={d}
              label={formatShortDate(d)}
              small
              selected={dataEscolhida === d}
              onPress={() => setDataEscolhida(d)}
            />
          ))}
        </ScrollView>
        <AppText variant="label" color={colors.muted} style={{ marginBottom: 10 }}>QUAL LOOK?</AppText>
        {looks.map((look) => (
          <Pressable
            key={look.id}
            onPress={() => setLookEscolhido(look.id)}
            style={[styles.lookOption, lookEscolhido === look.id && styles.lookOptionAtiva]}
          >
            <LookPreview
              pecas={pecasDoLook(look)}
              fotoBase={usuaria.foto_base}
              fotoMontada={look.foto_montada}
              style={styles.lookOptionThumb}
            />
            <View style={{ flex: 1 }}>
              <AppText variant="subtitle">{look.nome}</AppText>
              <AppText variant="caption" color={colors.muted}>{look.ocasiao}</AppText>
            </View>
            {lookEscolhido === look.id ? <Ionicons name="checkmark-circle" size={20} color={colors.plum} /> : null}
          </Pressable>
        ))}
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
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  weekHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, marginBottom: 10,
  },
  weekRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, gap: 4,
  },
  diaCard: {
    flex: 1, alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.md, paddingVertical: 7, paddingHorizontal: 2,
    borderWidth: 1, borderColor: colors.border,
  },
  diaHoje: { borderColor: colors.plum, borderWidth: 2 },
  miniatura: { width: '100%', marginTop: 3 },
  miniaturaVazia: {
    width: '100%', aspectRatio: 0.62, marginTop: 3,
    borderRadius: radius.sm, backgroundColor: colors.surfaceSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  section: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, marginTop: 24, marginBottom: 12,
  },
  emptySmall: {
    marginHorizontal: spacing.xl, backgroundColor: colors.surface,
    borderRadius: radius.md, padding: 16,
  },
  planejadoCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: spacing.xl, marginBottom: 10,
    backgroundColor: colors.surface, borderRadius: radius.md,
    padding: 10, ...shadows.card,
  },
  planejadoThumb: { width: 48 },
  statsCard: {
    marginHorizontal: spacing.xl, marginTop: 24,
    backgroundColor: colors.plum, borderRadius: radius.lg, padding: 18,
  },
  progressBg: {
    height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 14,
  },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.roseStrong },
  esquecidaCard: {
    width: 140, backgroundColor: colors.surface,
    borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.border,
  },
  lookOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, padding: 8, marginBottom: 8,
  },
  lookOptionAtiva: { borderColor: colors.plum, borderWidth: 2 },
  lookOptionThumb: { width: 42 },
});
