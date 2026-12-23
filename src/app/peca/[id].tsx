import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { PecaCard } from '../../components/PecaCard';
import { useApp } from '../../context/AppContext';
import { formatShortDate } from '../../lib/dates';
import { fonteImagem } from '../../lib/imagem';
import { combinaCom, diasSemUso } from '../../lib/styling';
import { colors, radius, shadows, spacing } from '../../theme/tokens';

export default function DetalhePecaScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pecas, looks, usos, toggleFavoritaPeca, registrarUsoPeca, removePeca } = useApp();
  const [expandirHistorico, setExpandirHistorico] = useState(false);

  const peca = pecas.find((p) => p.id === id);
  if (!peca) {
    return (
      <View style={styles.screen}>
        <AppText variant="subtitle" style={{ margin: 24 }}>Peça não encontrada.</AppText>
        <Button label="Voltar" onPress={() => router.back()} style={{ marginHorizontal: 24 }} />
      </View>
    );
  }

  const sugestoes = combinaCom(peca, pecas);
  const custoPorUso = peca.preco && peca.vezes_usada > 0 ? peca.preco / peca.vezes_usada : null;
  const usosDaPeca = usos.filter((u) => {
    const look = looks.find((l) => l.id === u.look_id);
    return look?.camadas.some((c) => c.peca_id === peca.id);
  }).sort((a, b) => b.data.localeCompare(a.data));

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Foto grande */}
        <View style={styles.photoWrap}>
          <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
            <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={10}>
              <Ionicons name="arrow-back" size={21} color={colors.plum} />
            </Pressable>
            <Pressable onPress={() => toggleFavoritaPeca(peca.id)} style={styles.iconBtn} hitSlop={10}>
              <Ionicons
                name={peca.favorita ? 'heart' : 'heart-outline'}
                size={20}
                color={peca.favorita ? colors.roseStrong : colors.plum}
              />
            </Pressable>
          </View>
          <Image
            source={fonteImagem(peca.foto_sem_fundo)}
            style={styles.foto}
            contentFit="contain"
          />
          <View style={styles.dotTag}>
            <View style={[styles.dot, { backgroundColor: peca.cor_hex }]} />
            <AppText variant="caption" weight="semibold" color={colors.plum}>{peca.cor}</AppText>
          </View>
        </View>

        <View style={styles.content}>
          <AppText variant="label" color={colors.plumSoft}>{peca.categoria}</AppText>
          <AppText variant="display" style={{ marginTop: 4 }}>{peca.nome}</AppText>
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>
            {peca.marca ? `${peca.marca} · ` : ''}{peca.tamanho ? `Tam. ${peca.tamanho}` : 'Tamanho não informado'}
          </AppText>

          {/* Dados */}
          <View style={styles.card}>
            <Linha label="Categoria" valor={peca.categoria} />
            <Linha label="Cor" valor={peca.cor} />
            <Linha label="Estação" valor={peca.estacao} />
            <Linha label="Ocasiões" valor={peca.ocasioes.join(', ')} />
            {peca.preco ? <Linha label="Preço pago" valor={`R$ ${peca.preco.toFixed(2).replace('.', ',')}`} /> : null}
          </View>

          {/* Uso e custo por uso */}
          <View style={styles.card}>
            <AppText variant="label" color={colors.muted} style={{ marginBottom: 12 }}>HISTÓRICO DE USO</AppText>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <AppText variant="title">{peca.vezes_usada}</AppText>
                <AppText variant="caption" color={colors.muted}>vezes usada</AppText>
              </View>
              <View style={styles.metric}>
                <AppText variant="title">
                  {custoPorUso ? `R$ ${custoPorUso.toFixed(2).replace('.', ',')}` : '—'}
                </AppText>
                <AppText variant="caption" color={colors.muted}>custo por uso</AppText>
              </View>
            </View>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 10 }}>
              {peca.ultimo_uso
                ? `Último uso: ${formatShortDate(peca.ultimo_uso)} (${diasSemUso(peca)} dias atrás)`
                : 'Ainda não foi usada em nenhum look'}
            </AppText>
            <Pressable onPress={() => setExpandirHistorico((v) => !v)} hitSlop={8}>
              <AppText variant="caption" weight="semibold" color={colors.plumSoft} style={{ marginTop: 8 }}>
                {expandirHistorico ? 'Ocultar datas' : `Ver ${usosDaPeca.length} registros de uso`}
              </AppText>
            </Pressable>
            {expandirHistorico ? (
              <View style={{ marginTop: 8 }}>
                {usosDaPeca.map((u) => (
                  <AppText key={u.id} variant="caption" color={colors.muted}>
                    • {formatShortDate(u.data)} {u.planejado ? '(planejado)' : ''}
                  </AppText>
                ))}
              </View>
            ) : null}
            <Button
              label="Registrar uso hoje"
              variant="soft"
              size="sm"
              onPress={() => registrarUsoPeca(peca.id)}
              style={{ marginTop: 12, alignSelf: 'flex-start' }}
            />
          </View>

          {/* Combina com */}
          {sugestoes.length > 0 ? (
            <View style={{ marginTop: 22 }}>
              <AppText variant="subtitle" style={{ marginBottom: 12 }}>Combina com</AppText>
              <View style={styles.sugestoesGrid}>
                {sugestoes.map((p) => (
                  <View key={p.id} style={{ flex: 1 }}>
                    <PecaCard
                      peca={p}
                      compact
                      onPress={() => router.push({ pathname: '/peca/[id]', params: { id: p.id } })}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <Button
            label="Excluir peça"
            variant="ghost"
            onPress={() =>
              Alert.alert('Excluir peça?', `Remover "${peca.nome}" do guarda-roupas e dos looks?`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Excluir', style: 'destructive', onPress: () => { removePeca(peca.id); router.back(); } },
              ])
            }
            style={{ marginTop: 20 }}
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button
          label="Montar look com esta peça"
          onPress={() => router.push({ pathname: '/criar-look', params: { pecaId: peca.id } })}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}

function Linha({ label, valor }: { label: string; valor: string }) {
  return (
    <View style={styles.linha}>
      <AppText variant="caption" color={colors.muted}>{label}</AppText>
      <AppText variant="caption" weight="semibold" style={{ flex: 1, textAlign: 'right' }}>{valor}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  photoWrap: {
    backgroundColor: colors.surfaceSoft,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    paddingBottom: 20,
  },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingBottom: 8,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center',
  },
  foto: { width: '100%', height: 280 },
  dotTag: {
    position: 'absolute', right: 20, bottom: 18,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surface, borderRadius: radius.pill,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  content: { paddingHorizontal: spacing.xl, marginTop: 20 },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: 16, marginTop: 18, ...shadows.card,
  },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  metrics: { flexDirection: 'row', gap: 40 },
  metric: { gap: 2 },
  sugestoesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.xl, paddingTop: 12,
  },
});
