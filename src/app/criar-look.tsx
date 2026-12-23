import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { Input } from '../components/ui/Input';
import { ModalSheet } from '../components/ui/ModalSheet';
import { LookPreview } from '../components/LookPreview';
import { useApp } from '../context/AppContext';
import { aiConfigurada, chaveLook, gerarLookIA } from '../lib/ai';
import { fonteImagem } from '../lib/imagem';
import { buscarClima, sugestaoPorTemperatura } from '../lib/weather';
import { OCASIOES, SLOTS, surpreendaMe } from '../lib/styling';
import { colors, radius, shadows, spacing } from '../theme/tokens';
import type { ClimaInfo, Look, Ocasiao, Peca, Posicao } from '../types';

const LABEL_SLOT: Record<Posicao, string> = {
  vestido: 'Vestido', cima: 'Cima', baixo: 'Baixo',
  calcado: 'Calçado', bolsa: 'Bolsa', acessorio: 'Acessório',
};

export default function CriarLookScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ ocasiao?: string; pecaId?: string }>();
  const {
    usuaria, pecas, addLook, registrarUsoLook,
    montagensRestantes, consumirMontagemIA,
  } = useApp();

  const [ocasiao, setOcasiao] = useState<Ocasiao>(
    (params.ocasiao as Ocasiao) || 'Casual',
  );
  const sugestaoInicial = useMemo(
    () => surpreendaMe(pecas, (params.ocasiao as Ocasiao) || 'Casual'),
    // intencionalmente uma vez na abertura
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [selecionadas, setSelecionadas] = useState<Record<Posicao, Peca | undefined>>(() => {
    const mapa = {} as Record<Posicao, Peca | undefined>;
    sugestaoInicial.forEach((p) => { mapa[p.posicao] = p; });
    const pecaFoco = params.pecaId ? pecas.find((p) => p.id === params.pecaId) : undefined;
    if (pecaFoco) {
      if (pecaFoco.posicao === 'vestido') {
        delete mapa.cima;
        delete mapa.baixo;
      } else if (pecaFoco.posicao === 'cima' || pecaFoco.posicao === 'baixo') {
        delete mapa.vestido;
      }
      mapa[pecaFoco.posicao] = pecaFoco;
    }
    return mapa;
  });
  const [clima, setClima] = useState<ClimaInfo | null>(null);
  const [slotEscolha, setSlotEscolha] = useState<Posicao | null>(null);
  const [fotoIA, setFotoIA] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);
  const [avisoIA, setAvisoIA] = useState<string | null>(null);
  const [salvarAberto, setSalvarAberto] = useState(false);
  const [nomeLook, setNomeLook] = useState('');
  const [usarHoje, setUsarHoje] = useState(true);

  useEffect(() => {
    buscarClima(usuaria.latitude, usuaria.longitude, usuaria.cidade).then(setClima);
  }, [usuaria.latitude, usuaria.longitude, usuaria.cidade]);

  const pecasDoLook = useMemo(
    () => Object.values(selecionadas).filter((p): p is Peca => Boolean(p)),
    [selecionadas],
  );

  const candidatasSlot = useMemo(() => {
    if (!slotEscolha) return [];
    const posicao = slotEscolha;
    const lista = pecas.filter((p) => p.posicao === posicao);
    const daOcasiao = lista.filter((p) => p.ocasioes.includes(ocasiao));
    return daOcasiao.length ? daOcasiao : lista;
  }, [slotEscolha, pecas, ocasiao]);

  function aplicarSugestao() {
    const sorteadas = surpreendaMe(pecas, ocasiao, clima);
    const mapa = {} as Record<Posicao, Peca | undefined>;
    sorteadas.forEach((p) => { mapa[p.posicao] = p; });
    setSelecionadas(mapa);
    setFotoIA(null);
    setAvisoIA(null);
  }

  function escolherPeca(peca: Peca) {
    setSelecionadas((atual) => {
      const proximo = { ...atual };
      // vestido e duas peças (cima+baixo) são alternativas entre si
      if (peca.posicao === 'vestido') {
        delete proximo.cima;
        delete proximo.baixo;
      } else if (peca.posicao === 'cima' || peca.posicao === 'baixo') {
        delete proximo.vestido;
      }
      proximo[peca.posicao] = peca;
      return proximo;
    });
    setFotoIA(null);
    setSlotEscolha(null);
    setAvisoIA(null);
  }

  function removerSlot(posicao: Posicao) {
    setSelecionadas((atual) => ({ ...atual, [posicao]: undefined }));
    setFotoIA(null);
  }

  async function gerarComIA() {
    if (!pecasDoLook.length) return;
    const chave = chaveLook(String(usuaria.foto_base ?? 'base'), pecasDoLook);
    setGerando(true);
    setAvisoIA(null);
    try {
      const resultado = await gerarLookIA(String(usuaria.foto_base ?? 'base'), pecasDoLook, chave);
      if (resultado.fotoMontada && resultado.etapas > 0) {
        if (!consumirMontagemIA()) {
          setAvisoIA('Sua cota mensal de montagens com IA acabou. A prévia segue disponível.');
        } else {
          setFotoIA(resultado.fotoMontada);
        }
      } else if (resultado.aviso) {
        setAvisoIA(resultado.aviso);
      }
    } finally {
      setGerando(false);
    }
  }

  function salvarLook() {
    if (!pecasDoLook.length) return;
    const look: Look = {
      id: `l-${Date.now()}`,
      usuaria_id: usuaria.id,
      nome: nomeLook.trim() || `Look ${ocasiao}`,
      ocasiao,
      foto_montada: fotoIA ?? undefined,
      camadas: pecasDoLook.map((p) => ({ peca_id: p.id, posicao: p.posicao })),
      favorito: false,
      criado_em: new Date().toISOString(),
      gerado_com_ia: Boolean(fotoIA),
    };
    addLook(look);
    if (usarHoje) registrarUsoLook(look.id);
    setSalvarAberto(false);
    setNomeLook('');
    router.back();
  }

  const slotsVisiveis = SLOTS.filter((s) =>
    pecas.some((p) => p.posicao === s.posicao),
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={21} color={colors.plum} />
        </Pressable>
        <AppText variant="subtitle">Criar look</AppText>
        <View style={styles.cota}>
          <Ionicons name="sparkles" size={12} color={colors.plum} />
          <AppText variant="caption" weight="semibold" color={colors.plum}>
            {montagensRestantes} IA
          </AppText>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 175 }}>
        {/* Ocasião + clima */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ocasioesRow}>
          {OCASIOES.map((o) => (
            <Chip key={o} label={o} small selected={ocasiao === o} onPress={() => { setOcasiao(o); setFotoIA(null); }} />
          ))}
        </ScrollView>

        <View style={styles.weather}>
          <View style={styles.weatherIcon}>
            <Ionicons
              name={clima?.icone === 'chuva' ? 'rainy-outline' : clima?.icone === 'frio' ? 'snow-outline' : clima?.icone === 'nuvem' ? 'cloud-outline' : 'sunny-outline'}
              size={20}
              color={colors.plum}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" weight="semibold" color={colors.plum}>
              {clima ? `${clima.temperatura}°C · ${clima.descricao}` : 'Clima do dia'}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {clima ? sugestaoPorTemperatura(clima.temperatura) : 'Carregando previsão...'}
            </AppText>
          </View>
          <AppText variant="caption" color={colors.muted}>{usuaria.cidade}</AppText>
        </View>

        {/* Provador */}
        <View style={styles.previewWrap}>
          <LookPreview
            pecas={pecasDoLook}
            fotoBase={usuaria.foto_base}
            fotoMontada={fotoIA}
            style={styles.preview}
          />
          <View style={styles.previewBadge}>
            <Ionicons name={fotoIA ? 'sparkles' : 'layers-outline'} size={12} color={fotoIA ? colors.white : colors.plum} />
            <AppText variant="label" color={fotoIA ? colors.white : colors.plum} style={{ fontSize: 9 }}>
              {fotoIA ? 'GERADO COM IA' : 'PRÉVIA DAS PEÇAS'}
            </AppText>
          </View>
          {gerando ? (
            <View style={styles.gerandoOverlay}>
              <ActivityIndicator color={colors.white} size="small" />
              <AppText variant="caption" color={colors.white} style={{ marginLeft: 8 }}>
                Vestindo suas peças com IA...
              </AppText>
            </View>
          ) : null}
        </View>

        {avisoIA ? (
          <View style={styles.aviso}>
            <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
            <AppText variant="caption" color={colors.ink} style={{ flex: 1 }}>{avisoIA}</AppText>
          </View>
        ) : null}

        {/* Carrossel de slots */}
        <AppText variant="label" color={colors.muted} style={{ marginHorizontal: spacing.xl, marginTop: 18, marginBottom: 10 }}>
          TROCAR PEÇA
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.slotsRow}>
          {slotsVisiveis.map((slot) => {
            const peca = selecionadas[slot.posicao];
            return (
              <View key={slot.posicao} style={styles.slotCard}>
                <Pressable onPress={() => setSlotEscolha(slot.posicao)} style={styles.slotPress}>
                  {peca ? (
                    <Image
                      source={fonteImagem(peca.foto_sem_fundo)}
                      style={styles.slotImage}
                      contentFit="contain"
                    />
                  ) : (
                    <Ionicons name="add" size={24} color={colors.plumSoft} />
                  )}
                </Pressable>
                {peca ? (
                  <Pressable onPress={() => removerSlot(slot.posicao)} style={styles.removeBtn} hitSlop={8}>
                    <Ionicons name="close" size={12} color={colors.white} />
                  </Pressable>
                ) : null}
                <AppText variant="caption" weight="semibold" color={colors.plum} style={{ marginTop: 6 }}>
                  {LABEL_SLOT[slot.posicao]}
                </AppText>
                <AppText variant="caption" color={colors.muted} numberOfLines={1} style={{ maxWidth: 84 }}>
                  {peca ? peca.nome : 'Escolher'}
                </AppText>
              </View>
            );
          })}
        </ScrollView>
      </ScrollView>

      {/* Ações */}
      <View style={[styles.bottomActions, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <View style={styles.actionsRow}>
          <Button
            label="Surpreenda-me"
            variant="soft"
            icon={<Ionicons name="shuffle-outline" size={17} color={colors.plum} />}
            onPress={aplicarSugestao}
            style={{ flex: 1 }}
          />
          <Button
            label={aiConfigurada ? 'Gerar com IA' : 'Prévia IA'}
            variant="outline"
            icon={<Ionicons name="sparkles-outline" size={17} color={colors.plum} />}
            onPress={gerarComIA}
            loading={gerando}
            disabled={!pecasDoLook.length || montagensRestantes === 0}
            style={{ flex: 1 }}
          />
        </View>
        <Button
          label="Salvar look"
          onPress={() => setSalvarAberto(true)}
          disabled={!pecasDoLook.length}
          fullWidth
          size="lg"
        />
      </View>

      {/* Escolha de peça por slot */}
      <ModalSheet
        visible={Boolean(slotEscolha)}
        title={slotEscolha ? `Escolher ${LABEL_SLOT[slotEscolha].toLowerCase()}` : ''}
        onClose={() => setSlotEscolha(null)}
      >
        {candidatasSlot.length === 0 ? (
          <AppText variant="body" color={colors.muted}>
            Você ainda não tem peças desta categoria. Cadastre uma pelo botão +.
          </AppText>
        ) : (
          <View style={styles.escolhaGrid}>
            {candidatasSlot.map((peca) => {
              const ativa = selecionadas[slotEscolha!]?.id === peca.id;
              return (
                <Pressable
                  key={peca.id}
                  onPress={() => escolherPeca(peca)}
                  style={[styles.escolhaItem, ativa && styles.escolhaAtiva]}
                >
                  <Image
                    source={fonteImagem(peca.foto_sem_fundo)}
                    style={styles.escolhaFoto}
                    contentFit="contain"
                  />
                  <AppText variant="caption" weight="semibold" numberOfLines={2}>{peca.nome}</AppText>
                  <View style={styles.escolhaCor}>
                    <View style={[styles.dot, { backgroundColor: peca.cor_hex }]} />
                    <AppText variant="caption" color={colors.muted}>{peca.cor}</AppText>
                  </View>
                  {ativa ? <Ionicons name="checkmark-circle" size={18} color={colors.plum} style={{ position: 'absolute', top: 6, right: 6 }} /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ModalSheet>

      {/* Salvar look */}
      <ModalSheet
        visible={salvarAberto}
        title="Salvar look"
        onClose={() => setSalvarAberto(false)}
        footer={<Button label="Salvar" onPress={salvarLook} fullWidth size="lg" />}
      >
        <Input
          label="Nome do look (opcional)"
          placeholder={`Look ${ocasiao}`}
          value={nomeLook}
          onChangeText={setNomeLook}
        />
        <Pressable onPress={() => setUsarHoje((v) => !v)} style={styles.checkRow}>
          <Ionicons
            name={usarHoje ? 'checkbox' : 'checkbox-outline'}
            size={22}
            color={colors.plum}
          />
          <AppText variant="body">Marcar como usado hoje no calendário</AppText>
        </Pressable>
        <AppText variant="caption" color={colors.muted}>
          {pecasDoLook.length} peças · {ocasiao}
        </AppText>
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingBottom: 10,
  },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  cota: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.rose, borderRadius: radius.pill,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  ocasioesRow: { paddingHorizontal: spacing.xl, paddingVertical: 10 },
  weather: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: spacing.xl, backgroundColor: colors.surface,
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  weatherIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceTint, alignItems: 'center', justifyContent: 'center' },
  previewWrap: { marginHorizontal: spacing.xl, marginTop: 14 },
  preview: { width: 290, alignSelf: 'center' },
  previewBadge: {
    position: 'absolute', left: 12, top: 12,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: radius.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  gerandoOverlay: {
    position: 'absolute', left: 20, right: 20, bottom: 20,
    backgroundColor: 'rgba(74,35,67,0.9)', borderRadius: radius.pill,
    paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  aviso: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginHorizontal: spacing.xl, marginTop: 10,
    backgroundColor: '#FFF3E8', borderRadius: radius.md, padding: 10,
  },
  slotsRow: { paddingHorizontal: spacing.xl, gap: 10 },
  slotCard: {
    width: 96, backgroundColor: colors.surface, borderRadius: radius.md,
    padding: 8, alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  slotPress: {
    width: 78, height: 78, borderRadius: radius.sm,
    backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center',
  },
  slotImage: { width: '92%', height: '92%' },
  removeBtn: {
    position: 'absolute', top: 4, right: 4,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.plumSoft, alignItems: 'center', justifyContent: 'center',
  },
  bottomActions: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.xl, paddingTop: 10, gap: 8,
    ...shadows.card,
  },
  actionsRow: { flexDirection: 'row', gap: 8 },
  escolhaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  escolhaItem: {
    width: '47%', backgroundColor: colors.surface, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, padding: 10, alignItems: 'center',
  },
  escolhaAtiva: { borderColor: colors.plum, borderWidth: 2 },
  escolhaFoto: { width: '100%', height: 110 },
  escolhaCor: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 },
});
