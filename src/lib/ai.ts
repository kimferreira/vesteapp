import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import type { Categoria, CorTag, Estacao, Ocasiao, Peca, Posicao, SugestaoIA } from '../types';

/**
 * Integração de IA do Veste.
 *
 * O app nunca guarda chaves de API: todas as chamadas passam por um backend próprio
 * (Supabase Edge Function `veste-ai`, em `supabase/functions/veste-ai/index.ts`).
 * Configure EXPO_PUBLIC_VESTES_AI_URL no .env para ativar:
 *   POST {URL}/remover-fundo   { image } -> { image }
 *   POST {URL}/classificar     { image } -> SugestaoIA
 *   POST {URL}/provar          { person, garment } -> { image }
 *
 * Sem o backend configurado, o app roda em modo de prévia local (colagem das peças),
 * com classificação heurística, para que todo o fluxo seja navegável desde já.
 */
const AI_URL = process.env.EXPO_PUBLIC_VESTES_AI_URL?.replace(/\/$/, '') ?? '';
export const aiConfigurada = Boolean(AI_URL);

const CACHE_KEY = 'veste:look-cache:v1';
const MAX_CACHE = 40;

interface CacheEntry {
  key: string;
  fotoMontada: string;
  criadoEm: number;
}

async function lerCache(): Promise<CacheEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as CacheEntry[]) : [];
  } catch {
    return [];
  }
}

async function gravarCache(entries: CacheEntry[]) {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(entries.slice(-MAX_CACHE)));
  } catch {
    // ignora falta de espaço
  }
}

function hashSimples(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function chaveLook(fotoBase: string, pecas: Peca[]): string {
  return hashSimples(
    [fotoBase, ...pecas.map((p) => `${p.id}:${p.foto_sem_fundo}`)].join('|'),
  );
}

export async function buscarCacheLook(chave: string): Promise<string | null> {
  const entries = await lerCache();
  return entries.find((e) => e.key === chave)?.fotoMontada ?? null;
}

export async function salvarCacheLook(chave: string, fotoMontada: string): Promise<void> {
  const entries = await lerCache();
  await gravarCache([...entries.filter((e) => e.key !== chave), {
    key: chave, fotoMontada, criadoEm: Date.now(),
  }]);
}

/** Converte uri local (file://, content://, asset) em data URI para o backend. */
async function paraDataUri(uri: string): Promise<string> {
  if (!uri || uri.startsWith('data:') || uri.startsWith('http')) return uri;
  try {
    const base64 = await new File(uri).base64();
    const mime = uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${base64}`;
  } catch {
    return uri;
  }
}

async function postAI<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const convertidas: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    convertidas[k] = typeof v === 'string' && (k === 'image' || k === 'person' || k === 'garment')
      ? await paraDataUri(v)
      : v;
  }
  const res = await fetch(`${AI_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(convertidas),
  });
  if (!res.ok) throw new Error(`Serviço de IA indisponível (${res.status})`);
  return (await res.json()) as T;
}

const PALETA: { tag: CorTag; hex: string; nomes: string[] }[] = [
  { tag: 'Ameixa', hex: '#5A2B4E', nomes: ['ameixa', 'vinho', 'plum', 'berinjela', 'bordô'] },
  { tag: 'Rosa', hex: '#E3A3B6', nomes: ['rosa', 'pink', 'blush', 'salmonado'] },
  { tag: 'Off-white', hex: '#F1E8DC', nomes: ['off', 'branco', 'cru', 'creme', 'linho'] },
  { tag: 'Bege', hex: '#D6C0A8', nomes: ['bege', 'nude', 'areia', 'caramelo', 'palha'] },
  { tag: 'Preto', hex: '#2E2630', nomes: ['preto', 'black', 'grafite'] },
  { tag: 'Azul', hex: '#5B7796', nomes: ['azul', 'jeans', 'marinho', 'denim'] },
  { tag: 'Terracota', hex: '#B96B56', nomes: ['terracota', 'tijolo', 'laranja', 'marrom'] },
  { tag: 'Dourado', hex: '#C99B4E', nomes: ['dourado', 'ouro', 'gold'] },
];

export function corPorNome(texto: string): { cor: CorTag; cor_hex: string } {
  const t = texto.toLowerCase();
  for (const item of PALETA) {
    if (item.nomes.some((n) => t.includes(n))) return { cor: item.tag, cor_hex: item.hex };
  }
  return { cor: 'Outra', cor_hex: '#B9A9B4' };
}

function categoriaPorNome(texto: string): { categoria: Categoria; posicao: Posicao } {
  const t = texto.toLowerCase();
  if (t.includes('vestido')) return { categoria: 'Vestidos', posicao: 'vestido' };
  if (t.includes('calça') || t.includes('jeans') || t.includes('pantalona')) return { categoria: 'Calças', posicao: 'baixo' };
  if (t.includes('saia')) return { categoria: 'Saias', posicao: 'baixo' };
  if (t.includes('bolsa') || t.includes('carteira')) return { categoria: 'Bolsas', posicao: 'bolsa' };
  if (t.includes('sapato') || t.includes('scarpin') || t.includes('bota') || t.includes('tênis') || t.includes('sandal')) {
    return { categoria: 'Calçados', posicao: 'calcado' };
  }
  if (t.includes('colar') || t.includes('brinco') || t.includes('lenço') || t.includes('cinto') || t.includes('óculos')) {
    return { categoria: 'Acessórios', posicao: 'acessorio' };
  }
  return { categoria: 'Blusas', posicao: 'cima' };
}

function sugestaoHeuristica(nomeArquivo?: string): SugestaoIA {
  const texto = (nomeArquivo ?? '').replace(/[_-]+/g, ' ').replace(/\.[^.]+$/, '');
  const { categoria, posicao } = categoriaPorNome(texto);
  const { cor, cor_hex } = corPorNome(texto);
  return {
    categoria,
    posicao,
    cor,
    cor_hex,
    estacao: 'Todas' as Estacao,
    ocasioes: ['Casual', 'Trabalho'] as Ocasiao[],
    nome_sugerido: texto.trim() ? texto.charAt(0).toUpperCase() + texto.slice(1) : 'Nova peça',
    confianca: 'heuristica',
  };
}

export interface ProcessamentoPeca {
  fotoSemFundo: string;
  sugestao: SugestaoIA;
  fundoRemovido: boolean;
}

export async function processarNovaPeca(uri: string, nomeArquivo?: string): Promise<ProcessamentoPeca> {
  if (!aiConfigurada) {
    return { fotoSemFundo: uri, sugestao: sugestaoHeuristica(nomeArquivo), fundoRemovido: false };
  }
  try {
    const [bg, classificacao] = await Promise.all([
      postAI<{ image: string }>('/remover-fundo', { image: uri }),
      postAI<SugestaoIA>('/classificar', { image: uri }),
    ]);
    return {
      fotoSemFundo: bg.image,
      sugestao: { ...classificacao, confianca: 'ia' },
      fundoRemovido: true,
    };
  } catch {
    return { fotoSemFundo: uri, sugestao: sugestaoHeuristica(nomeArquivo), fundoRemovido: false };
  }
}

export interface ResultadoTryOn {
  fotoMontada?: string;
  geradoComIa: boolean;
  etapas: number;
  aviso?: string;
}

/**
 * A maioria das APIs de try-on veste UMA peça por geração.
 * Encadeamos as gerações: a imagem gerada vira a pessoa base da próxima peça.
 */
export async function gerarLookIA(
  fotoBase: string,
  pecas: Peca[],
  chaveCache: string,
): Promise<ResultadoTryOn> {
  if (pecas.length === 0) return { geradoComIa: false, etapas: 0 };
  const cache = await buscarCacheLook(chaveCache);
  if (cache) return { fotoMontada: cache, geradoComIa: true, etapas: 0 };

  if (!aiConfigurada) {
    return {
      geradoComIa: false,
      etapas: 0,
      aviso: 'Prévia local: configure EXPO_PUBLIC_VESTES_AI_URL para gerar a foto com IA.',
    };
  }

  try {
    let atual = fotoBase;
    for (const peca of pecas) {
      const res = await postAI<{ image: string }>('/provar', {
        person: atual,
        garment: peca.foto_sem_fundo,
        categoria: peca.categoria,
      });
      atual = res.image;
    }
    await salvarCacheLook(chaveCache, atual);
    return { fotoMontada: atual, geradoComIa: true, etapas: pecas.length };
  } catch {
    return {
      geradoComIa: false,
      etapas: 0,
      aviso: 'Não foi possível gerar com IA agora. Exibindo a prévia com as peças sobrepostas.',
    };
  }
}
