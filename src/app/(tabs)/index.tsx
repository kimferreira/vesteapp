import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Chip, SectionHeader } from '../../components/ui/Chip';
import { Input } from '../../components/ui/Input';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { Button } from '../../components/ui/Button';
import { PecaCard } from '../../components/PecaCard';
import { LookPreview } from '../../components/LookPreview';
import { useApp } from '../../context/AppContext';
import { buscarClima, sugestaoPorTemperatura } from '../../lib/weather';
import { CATEGORIAS, CORES, ESTACOES, OCASIOES, ehEsquecida, surpreendaMe } from '../../lib/styling';
import { colors, radius, shadows, spacing } from '../../theme/tokens';
import type { FiltrosCatalogo } from '../../types';

const FILTROS_INICIAIS: FiltrosCatalogo = {
  busca: '',
  categoria: 'Todas',
  cor: 'Todas',
  estacao: 'Todas',
  ocasiao: 'Todas',
  favoritos: false,
  esquecidas: false,
};

export default function GuardaRoupasScreen() {
  const insets = useSafeAreaInsets();
  const { usuaria, pecas, toggleFavoritaPeca } = useApp();
  const [filtros, setFiltros] = useState<FiltrosCatalogo>(FILTROS_INICIAIS);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [clima, setClima] = useState<{ temperatura: number; descricao: string } | null>(null);

  React.useEffect(() => {
    buscarClima(usuaria.latitude, usuaria.longitude, usuaria.cidade).then((c) =>
      setClima({ temperatura: c.temperatura, descricao: c.descricao }),
    );
  }, [usuaria.latitude, usuaria.longitude, usuaria.cidade]);

  const lookDestaque = useMemo(() => surpreendaMe(pecas, 'Casual', null, () => 0.42), [pecas]);

  const ativos = useMemo(
    () =>
      Number(filtros.cor !== 'Todas') +
      Number(filtros.estacao !== 'Todas') +
      Number(filtros.ocasiao !== 'Todas') +
      Number(filtros.favoritos) +
      Number(filtros.esquecidas),
    [filtros],
  );

  const filtradas = useMemo(() => {
    const q = filtros.busca.trim().toLowerCase();
    return pecas.filter((p) => {
      if (q && !`${p.nome} ${p.marca ?? ''} ${p.categoria} ${p.cor}`.toLowerCase().includes(q)) return false;
      if (filtros.categoria !== 'Todas' && p.categoria !== filtros.categoria) return false;
      if (filtros.cor !== 'Todas' && p.cor !== filtros.cor) return false;
      if (filtros.estacao !== 'Todas' && p.estacao !== filtros.estacao && p.estacao !== 'Todas') return false;
      if (filtros.ocasiao !== 'Todas' && !p.ocasioes.includes(filtros.ocasiao)) return false;
      if (filtros.favoritos && !p.favorita) return false;
      if (filtros.esquecidas && !ehEsquecida(p)) return false;
      return true;
    });
  }, [pecas, filtros]);

  const saudacao = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 130 }}
      >
        <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
          <View>
            <AppText variant="caption" weight="semibold" color={colors.plumSoft}>
              MEU GUARDA-ROUPAS
            </AppText>
            <AppText variant="display" style={{ marginTop: 2 }}>
              {saudacao()}, {usuaria.nome.split(' ')[0]}
            </AppText>
          </View>
          <Pressable
            onPress={() => router.push('/onboarding')}
            style={styles.avatar}
            accessibilityLabel="Abrir onboarding"
          >
            <Ionicons name="person" size={22} color={colors.plum} />
          </Pressable>
        </View>

        {/* Sugestão do dia */}
        <Pressable
          onPress={() => router.push({ pathname: '/criar-look', params: { ocasiao: 'Casual' } })}
          style={styles.hero}
        >
          <View style={styles.heroText}>
            <View style={styles.heroTag}>
              <Ionicons name="sunny-outline" size={13} color={colors.rose} />
              <AppText variant="label" color={colors.rose} style={{ fontSize: 10 }}>
                {clima ? `${clima.temperatura}° · ${clima.descricao}` : 'SUGESTÃO DO DIA'}
              </AppText>
            </View>
            <AppText variant="subtitle" color={colors.white} style={{ marginTop: 8 }}>
              Não sabe o que vestir hoje?
            </AppText>
            <AppText variant="caption" color={colors.rose} style={{ marginTop: 2 }}>
              {clima ? sugestaoPorTemperatura(clima.temperatura) : 'Monte um look com o que você já tem'}
            </AppText>
          </View>
          <View style={styles.heroLook}>
            <LookPreview
              pecas={lookDestaque}
              fotoBase={usuaria.foto_base}
              style={styles.heroLookImg}
            />
          </View>
        </Pressable>

        {/* Busca + filtros */}
        <View style={styles.searchRow}>
          <Input
            icon="search"
            placeholder="Buscar peça..."
            value={filtros.busca}
            onChangeText={(busca) => setFiltros((f) => ({ ...f, busca }))}
            containerStyle={{ flex: 1 }}
            returnKeyType="search"
          />
          <Pressable
            onPress={() => setFiltrosAbertos(true)}
            style={[styles.filterBtn, ativos > 0 && styles.filterBtnActive]}
          >
            <Ionicons name="options-outline" size={20} color={ativos > 0 ? colors.white : colors.plum} />
            {ativos > 0 ? (
              <View style={styles.badge}>
                <AppText variant="caption" weight="bold" color={colors.white} style={{ fontSize: 10 }}>
                  {ativos}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Chips de categoria */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ paddingHorizontal: spacing.xl }}>
          {CATEGORIAS.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={filtros.categoria === cat}
              onPress={() => setFiltros((f) => ({ ...f, categoria: cat }))}
            />
          ))}
        </ScrollView>

        {/* Atalhos rápidos */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickRow} contentContainerStyle={{ paddingHorizontal: spacing.xl }}>
          <Chip
            small
            label="Favoritas"
            selected={filtros.favoritos}
            dot={colors.roseStrong}
            onPress={() => setFiltros((f) => ({ ...f, favoritos: !f.favoritos }))}
          />
          <Chip
            small
            label="Não uso há tempos"
            selected={filtros.esquecidas}
            dot={colors.warning}
            onPress={() => setFiltros((f) => ({ ...f, esquecidas: !f.esquecidas }))}
          />
          {filtros.cor !== 'Todas' ? (
            <Chip small label={`Cor: ${filtros.cor}`} selected onPress={() => setFiltros((f) => ({ ...f, cor: 'Todas' }))} />
          ) : null}
          {filtros.estacao !== 'Todas' ? (
            <Chip small label={filtros.estacao} selected onPress={() => setFiltros((f) => ({ ...f, estacao: 'Todas' }))} />
          ) : null}
        </ScrollView>

        <View style={styles.listHeader}>
          <SectionHeader
            title={`${filtradas.length} ${filtradas.length === 1 ? 'peça' : 'peças'}`}
            action={ativos > 0 ? 'Limpar filtros' : undefined}
            onAction={() => setFiltros(FILTROS_INICIAIS)}
          />
        </View>

        {filtradas.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="shirt-outline" size={38} color={colors.plumFaint} />
            <AppText variant="subtitle" style={{ marginTop: 12 }}>
              {pecas.length === 0 ? 'Seu guarda-roupas começa aqui' : 'Nenhuma peça encontrada'}
            </AppText>
            <AppText variant="caption" color={colors.muted} style={{ textAlign: 'center', marginTop: 4 }}>
              {pecas.length === 0
                ? 'Fotografe suas primeiras peças pelo botão + ou faça o tutorial rápido.'
                : 'Ajuste os filtros ou catalogue uma peça nova pelo botão +.'}
            </AppText>
            {pecas.length === 0 ? (
              <Button
                label="Fazer tutorial rápido"
                variant="soft"
                onPress={() => router.push('/onboarding')}
                style={{ marginTop: 16 }}
              />
            ) : null}
          </View>
        ) : (
          <FlatList
            data={filtradas}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 12 }}
            contentContainerStyle={{ gap: 12, paddingHorizontal: spacing.xl }}
            renderItem={({ item }) => (
              <View style={{ flex: 1 }}>
                <PecaCard
                  peca={item}
                  onPress={() => router.push({ pathname: '/peca/[id]', params: { id: item.id } })}
                  onToggleFavorita={() => toggleFavoritaPeca(item.id)}
                />
              </View>
            )}
          />
        )}
      </ScrollView>

      <ModalSheet
        visible={filtrosAbertos}
        title="Filtrar peças"
        onClose={() => setFiltrosAbertos(false)}
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Limpar" variant="soft" onPress={() => setFiltros(FILTROS_INICIAIS)} />
            <Button label="Ver peças" onPress={() => setFiltrosAbertos(false)} style={{ flex: 1 }} />
          </View>
        }
      >
        <GrupoFiltro titulo="Cor">
          <View style={styles.gradeCores}>
            <Chip label="Todas" small selected={filtros.cor === 'Todas'} onPress={() => setFiltros((f) => ({ ...f, cor: 'Todas' }))} />
            {CORES.map((c) => (
              <Chip
                key={c.tag}
                label={c.tag}
                small
                dot={c.hex}
                selected={filtros.cor === c.tag}
                onPress={() => setFiltros((f) => ({ ...f, cor: c.tag }))}
              />
            ))}
          </View>
        </GrupoFiltro>
        <GrupoFiltro titulo="Estação">
          <View style={styles.gradeChips}>
            {ESTACOES.map((e) => (
              <Chip key={e} label={e} small selected={filtros.estacao === e} onPress={() => setFiltros((f) => ({ ...f, estacao: e }))} />
            ))}
          </View>
        </GrupoFiltro>
        <GrupoFiltro titulo="Ocasião">
          <View style={styles.gradeChips}>
            {OCASIOES.map((o) => (
              <Chip key={o} label={o} small selected={filtros.ocasiao === o} onPress={() => setFiltros((f) => ({ ...f, ocasiao: o }))} />
            ))}
          </View>
        </GrupoFiltro>
        <GrupoFiltro titulo="Uso">
          <View style={styles.gradeChips}>
            <Chip small label="Só favoritas" selected={filtros.favoritos} onPress={() => setFiltros((f) => ({ ...f, favoritos: !f.favoritos }))} />
            <Chip small label="Não uso há tempos" selected={filtros.esquecidas} onPress={() => setFiltros((f) => ({ ...f, esquecidas: !f.esquecidas }))} />
          </View>
        </GrupoFiltro>
      </ModalSheet>
    </View>
  );
}

function GrupoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <AppText variant="label" color={colors.muted} style={{ marginBottom: 10 }}>{titulo}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingBottom: 16,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.rose,
    alignItems: 'center', justifyContent: 'center',
  },
  hero: {
    marginHorizontal: spacing.xl,
    backgroundColor: colors.plum,
    borderRadius: radius.lg,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.fab,
  },
  heroText: { flex: 1 },
  heroTag: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(243, 215, 222, 0.16)',
    borderRadius: radius.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  heroLook: {
    marginLeft: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  heroLookImg: { width: 64 },
  searchRow: {
    flexDirection: 'row', gap: 10, paddingHorizontal: spacing.xl,
    marginTop: 18, alignItems: 'flex-end',
  },
  filterBtn: {
    width: 48, height: 48, borderRadius: radius.md,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  filterBtnActive: { backgroundColor: colors.plum, borderColor: colors.plum },
  badge: {
    position: 'absolute', top: -5, right: -5,
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.roseStrong, alignItems: 'center', justifyContent: 'center',
  },
  chips: { marginTop: 16 },
  quickRow: { marginTop: 10 },
  listHeader: { paddingHorizontal: spacing.xl, marginTop: 18 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32 },
  gradeCores: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  gradeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
