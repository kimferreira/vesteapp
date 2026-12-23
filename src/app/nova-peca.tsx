import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { Input } from '../components/ui/Input';
import { useApp } from '../context/AppContext';
import { aiConfigurada, processarNovaPeca } from '../lib/ai';
import { fonteImagem } from '../lib/imagem';
import { CATEGORIAS, CORES, ESTACOES, OCASIOES } from '../lib/styling';
import { colors, radius, spacing } from '../theme/tokens';
import type { Categoria, CorTag, Estacao, Ocasiao, Peca, Posicao, SugestaoIA } from '../types';

const POSICAO_POR_CATEGORIA: Record<Categoria, Posicao> = {
  Blusas: 'cima',
  Calças: 'baixo',
  Vestidos: 'vestido',
  Saias: 'baixo',
  Calçados: 'calcado',
  Bolsas: 'bolsa',
  Acessórios: 'acessorio',
};

export default function NovaPecaScreen() {
  const insets = useSafeAreaInsets();
  const { usuaria, addPeca } = useApp();

  const [foto, setFoto] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [fundoRemovido, setFundoRemovido] = useState(false);
  const [origemSugestao, setOrigemSugestao] = useState<'ia' | 'heuristica' | null>(null);
  const [modoMutirao, setModoMutirao] = useState(false);
  const [catalogadas, setCatalogadas] = useState(0);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('Blusas');
  const [cor, setCor] = useState<CorTag>('Off-white');
  const [corHex, setCorHex] = useState('#F1E8DC');
  const [estacao, setEstacao] = useState<Estacao>('Todas');
  const [ocasioes, setOcasioes] = useState<Ocasiao[]>(['Casual']);
  const [marca, setMarca] = useState('');
  const [tamanho, setTamanho] = useState('');
  const [preco, setPreco] = useState('');

  async function selecionarFoto(origem: 'camera' | 'galeria') {
    try {
      if (origem === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return;
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) return;
      }
      const result =
        origem === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.85, allowsEditing: true, aspect: [3, 4] })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [3, 4] });
      if (result.canceled) return;
      const uri = result.assets[0].uri;
      setFoto(uri);
      setProcessando(true);
      const processada = await processarNovaPeca(uri, result.assets[0].fileName ?? undefined);
      aplicarSugestao(processada.sugestao);
      setFoto(processada.fotoSemFundo);
      setFundoRemovido(processada.fundoRemovido);
      setOrigemSugestao(processada.sugestao.confianca);
    } finally {
      setProcessando(false);
    }
  }

  function aplicarSugestao(s: SugestaoIA) {
    setNome(s.nome_sugerido);
    setCategoria(s.categoria);
    setCor(s.cor);
    setCorHex(s.cor_hex);
    setEstacao(s.estacao);
    setOcasioes(s.ocasioes);
  }

  function limparFormulario() {
    setFoto(null);
    setNome('');
    setCategoria('Blusas');
    setCor('Off-white');
    setCorHex('#F1E8DC');
    setEstacao('Todas');
    setOcasioes(['Casual']);
    setMarca('');
    setTamanho('');
    setPreco('');
    setFundoRemovido(false);
    setOrigemSugestao(null);
  }

  function alternarOcasiao(o: Ocasiao) {
    setOcasioes((lista) =>
      lista.includes(o) ? (lista.length > 1 ? lista.filter((x) => x !== o) : lista) : [...lista, o],
    );
  }

  async function salvar() {
    if (!foto || !nome.trim()) return;
    setSalvando(true);
    const peca: Peca = {
      id: `p-${Date.now()}`,
      usuaria_id: usuaria.id,
      foto_original: foto,
      foto_sem_fundo: foto,
      nome: nome.trim(),
      categoria,
      posicao: POSICAO_POR_CATEGORIA[categoria],
      cor,
      cor_hex: corHex,
      cores_secundarias: [],
      estacao,
      ocasioes,
      marca: marca.trim() || undefined,
      tamanho: tamanho.trim() || undefined,
      preco: preco ? Number(preco.replace(',', '.')) || undefined : undefined,
      favorita: false,
      vezes_usada: 0,
      criada_em: new Date().toISOString(),
      fundo_removido: fundoRemovido,
    };
    addPeca(peca);
    setSalvando(false);
    setCatalogadas((n) => n + 1);
    if (modoMutirao) {
      limparFormulario();
    } else {
      router.back();
    }
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="close" size={22} color={colors.plum} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <AppText variant="subtitle">Nova peça</AppText>
          {modoMutirao ? (
            <AppText variant="caption" color={colors.plumSoft}>{catalogadas} catalogadas agora</AppText>
          ) : null}
        </View>
        <Pressable
          onPress={() => setModoMutirao((v) => !v)}
          hitSlop={8}
          style={[styles.mutiraoBtn, modoMutirao && styles.mutiraoOn]}
        >
          <Ionicons name="layers-outline" size={16} color={modoMutirao ? colors.white : colors.plum} />
          <AppText variant="caption" weight="semibold" color={modoMutirao ? colors.white : colors.plum}>
            Mutirão
          </AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Foto da peça */}
        <View style={styles.photoCard}>
          {foto ? (
            <>
              <Image
                source={fonteImagem(foto)}
                style={styles.foto}
                contentFit="contain"
              />
              {processando ? (
                <View style={styles.processing}>
                  <ActivityIndicator color={colors.white} size="small" />
                  <AppText variant="caption" color={colors.white} style={{ marginLeft: 8 }}>
                    Removendo fundo e analisando...
                  </AppText>
                </View>
              ) : (
                <View style={styles.photoStatus}>
                  <Ionicons
                    name={fundoRemovido ? 'checkmark-circle' : 'information-circle-outline'}
                    size={14}
                    color={fundoRemovido ? colors.success : colors.warning}
                  />
                  <AppText variant="caption" color={colors.muted}>
                    {fundoRemovido
                      ? 'Fundo removido · dados sugeridos pela IA'
                      : aiConfigurada
                        ? 'Foto original · IA indisponível no momento'
                        : 'Prévia local · configure a IA para remover fundo'}
                  </AppText>
                </View>
              )}
            </>
          ) : (
            <View style={styles.photoPlaceholder}>
              <View style={styles.cameraCircle}>
                <Ionicons name="camera-outline" size={32} color={colors.plum} />
              </View>
              <AppText variant="subtitle" style={{ marginTop: 12 }}>Fotografe sua peça</AppText>
              <AppText variant="caption" color={colors.muted} style={{ textAlign: 'center', marginTop: 4 }}>
                Fundo limpo, luz natural. A gente cuida do resto.
              </AppText>
            </View>
          )}
        </View>

        {foto ? (
          <View style={styles.actionsRow}>
            <Button
              label="Câmera"
              variant="soft"
              icon={<Ionicons name="camera-outline" size={17} color={colors.plum} />}
              onPress={() => selecionarFoto('camera')}
              style={{ flex: 1 }}
            />
            <Button
              label="Galeria"
              variant="soft"
              icon={<Ionicons name="image-outline" size={17} color={colors.plum} />}
              onPress={() => selecionarFoto('galeria')}
              style={{ flex: 1 }}
            />
          </View>
        ) : (
          <View style={styles.actionsRow}>
            <Button
              label="Tirar foto"
              icon={<Ionicons name="camera" size={17} color={colors.white} />}
              onPress={() => selecionarFoto('camera')}
              style={{ flex: 1 }}
            />
            <Button
              label="Galeria"
              variant="outline"
              onPress={() => selecionarFoto('galeria')}
              style={{ flex: 1 }}
            />
          </View>
        )}

        {origemSugestao ? (
          <View style={styles.aiBanner}>
            <Ionicons name="sparkles" size={15} color={colors.plum} />
            <AppText variant="caption" color={colors.plum} weight="semibold">
              {origemSugestao === 'ia'
                ? 'Dados preenchidos pela IA — confira e edite'
                : 'Sugestão automática pelo nome do arquivo — confira e edite'}
            </AppText>
          </View>
        ) : null}

        <View style={styles.form}>
          <Input label="Nome da peça" placeholder="Ex.: Blusa de linho off-white" value={nome} onChangeText={setNome} />

          <Grupo titulo="Categoria">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: spacing.xl }}>
              {CATEGORIAS.filter((c) => c !== 'Todas').map((c) => (
                <Chip key={c} label={c} small selected={categoria === c} onPress={() => setCategoria(c)} />
              ))}
            </ScrollView>
          </Grupo>

          <Grupo titulo="Cor predominante">
            <View style={styles.coresGrid}>
              {CORES.slice(0, 8).map((c) => (
                <Pressable
                  key={c.tag}
                  onPress={() => { setCor(c.tag); setCorHex(c.hex); }}
                  style={styles.corItem}
                >
                  <View style={[styles.corBola, { backgroundColor: c.hex }, cor === c.tag && styles.corSelecionada]}>
                    {cor === c.tag ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                  </View>
                  <AppText variant="caption" color={cor === c.tag ? colors.plum : colors.muted} weight={cor === c.tag ? 'semibold' : 'regular'}>
                    {c.tag}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </Grupo>

          <Grupo titulo="Estação">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: spacing.xl }}>
              {ESTACOES.filter((e) => e !== 'Todas').map((e) => (
                <Chip key={e} label={e} small selected={estacao === e} onPress={() => setEstacao(estacao === e ? 'Todas' : e)} />
              ))}
            </ScrollView>
          </Grupo>

          <Grupo titulo="Ocasiões">
            <View style={styles.ocasioes}>
              {OCASIOES.filter((o) => o !== 'Todas').map((o) => (
                <Chip key={o} label={o} small selected={ocasioes.includes(o)} onPress={() => alternarOcasiao(o)} />
              ))}
            </View>
          </Grupo>

          <View style={styles.twoCols}>
            <Input label="Marca (opcional)" placeholder="Ex.: Zara" value={marca} onChangeText={setMarca} />
            <Input label="Tamanho" placeholder="Ex.: M" value={tamanho} onChangeText={setTamanho} />
          </View>
          <Input
            label="Preço pago (opcional)"
            placeholder="R$ 0,00"
            keyboardType="decimal-pad"
            value={preco}
            onChangeText={setPreco}
          />
          <AppText variant="caption" color={colors.muted}>
            O preço ajuda a calcular o custo por uso dessa peça.
          </AppText>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Button
          label={modoMutirao ? 'Salvar e catalogar outra' : 'Salvar no guarda-roupas'}
          onPress={salvar}
          loading={salvando}
          disabled={!foto || !nome.trim()}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      <AppText variant="label" color={colors.muted} style={{ marginBottom: 10 }}>{titulo}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingBottom: 12,
  },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  mutiraoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  mutiraoOn: { backgroundColor: colors.plum, borderColor: colors.plum },
  photoCard: {
    marginHorizontal: spacing.xl,
    height: 250,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  foto: { width: '88%', height: '88%' },
  photoPlaceholder: { alignItems: 'center', paddingHorizontal: 30 },
  cameraCircle: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: colors.rose, alignItems: 'center', justifyContent: 'center',
  },
  processing: {
    position: 'absolute', bottom: 10, left: 10, right: 10,
    backgroundColor: 'rgba(74,35,67,0.9)', borderRadius: radius.pill,
    paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  photoStatus: {
    position: 'absolute', bottom: 8, left: 10, right: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  actionsRow: { flexDirection: 'row', gap: 10, marginHorizontal: spacing.xl, marginTop: 12 },
  aiBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: spacing.xl, marginTop: 12,
    backgroundColor: colors.surfaceTint, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  form: { paddingHorizontal: spacing.xl, marginTop: 20 },
  coresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  corItem: { alignItems: 'center', width: 62, gap: 4 },
  corBola: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(0,0,0,0.07)',
  },
  corSelecionada: { borderColor: colors.plum, borderWidth: 3 },
  ocasioes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  twoCols: { flexDirection: 'row', gap: 10, marginTop: 14 },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.border,
    paddingTop: 12, paddingHorizontal: spacing.xl,
  },
});
