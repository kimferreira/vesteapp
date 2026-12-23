import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import type { AppData } from './storage';
import type { Look, Peca, UsoLook, Usuaria } from '../types';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') ?? '';
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabaseConfigurada = Boolean(URL && ANON);

export const supabase: SupabaseClient | null = supabaseConfigurada
  ? createClient(URL, ANON, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

const cacheUploads = new Map<string, string>();

/** Só faz upload de arquivos locais (file://, content://); URLs e assets do bundle passam direto. */
function precisaUpload(uri?: string | number | null): uri is string {
  return typeof uri === 'string' && (uri.startsWith('file:') || uri.startsWith('content:'));
}

export async function uploadFoto(
  uri: string | number | null | undefined,
  userId: string,
  pasta: 'pecas' | 'perfil',
): Promise<string | null | undefined> {
  if (!supabase || !precisaUpload(uri)) return undefined;
  const emCache = cacheUploads.get(uri);
  if (emCache) return emCache;

  try {
    const arquivo = new File(uri);
    const dados = await arquivo.arrayBuffer();
    const extensao = uri.toLowerCase().includes('.png') ? 'png' : 'jpg';
    const contentType = extensao === 'png' ? 'image/png' : 'image/jpeg';
    const caminho = `${userId}/${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;

    const { error } = await supabase.storage.from('fotos').upload(caminho, dados, { contentType });
    if (error) throw error;

    const { data } = supabase.storage.from('fotos').getPublicUrl(caminho);
    cacheUploads.set(uri, data.publicUrl);
    return data.publicUrl;
  } catch {
    return undefined;
  }
}

interface UsuariaRow extends Omit<Usuaria, 'foto_base' | 'medidas'> {
  foto_base: string | null;
  medidas?: Usuaria['medidas'] | null;
}

type LookRow = Omit<Look, 'camadas'>;
interface LookPecaRow {
  look_id: string;
  peca_id: string;
  posicao: Peca['posicao'];
}
interface UsoLookRow extends UsoLook {
  usuaria_id: string;
}

function paraRow(dados: AppData, userId: string) {
  const usuaria: UsuariaRow = {
    ...dados.usuaria,
    id: userId,
    foto_base: typeof dados.usuaria.foto_base === 'string' ? dados.usuaria.foto_base : null,
  };
  const pecas: Peca[] = dados.pecas.map((p) => ({ ...p, usuaria_id: userId }));
  const looks: LookRow[] = dados.looks.map((l) => ({
    id: l.id,
    usuaria_id: userId,
    nome: l.nome,
    ocasiao: l.ocasiao,
    foto_montada: l.foto_montada,
    favorito: l.favorito,
    criado_em: l.criado_em,
    gerado_com_ia: l.gerado_com_ia,
  }));
  const lookPecas: LookPecaRow[] = dados.looks.flatMap((l) =>
    l.camadas.map((c) => ({ look_id: l.id, peca_id: c.peca_id, posicao: c.posicao })),
  );
  const usos: UsoLookRow[] = dados.usos.map((u) => ({ ...u, usuaria_id: userId }));
  return { usuaria, pecas, looks, lookPecas, usos };
}

/** Envia fotos locais ao Storage e grava todo o estado no Postgres da usuária. */
export async function sincronizarComSupabase(dados: AppData, userId: string): Promise<AppData> {
  if (!supabase) return dados;

  const [fotoPerfil, fotoBase] = await Promise.all([
    uploadFoto(dados.usuaria.foto_perfil, userId, 'perfil'),
    uploadFoto(dados.usuaria.foto_base, userId, 'perfil'),
  ]);
  const pecas: Peca[] = await Promise.all(
    dados.pecas.map(async (p) => ({
      ...p,
      foto_original: (await uploadFoto(p.foto_original, userId, 'pecas')) ?? (p.foto_original as string),
      foto_sem_fundo: (await uploadFoto(p.foto_sem_fundo, userId, 'pecas')) ?? (p.foto_sem_fundo as string),
    })),
  );
  const atualizado: AppData = {
    usuaria: {
      ...dados.usuaria,
      foto_perfil: fotoPerfil ?? dados.usuaria.foto_perfil,
      foto_base: fotoBase ?? (typeof dados.usuaria.foto_base === 'string' ? dados.usuaria.foto_base : null),
    },
    pecas,
    looks: dados.looks,
    usos: dados.usos,
  };

  const { usuaria, looks, lookPecas, usos } = paraRow(atualizado, userId);

  const erros: string[] = [];
  const r1 = await supabase.from('usuarias').upsert(usuaria, { onConflict: 'id' });
  if (r1.error) erros.push(`usuarias: ${r1.error.message}`);
  if (pecas.length) {
    const r2 = await supabase.from('pecas').upsert(pecas, { onConflict: 'id' });
    if (r2.error) erros.push(`pecas: ${r2.error.message}`);
  }
  if (looks.length) {
    const r3 = await supabase.from('looks').upsert(looks, { onConflict: 'id' });
    if (r3.error) erros.push(`looks: ${r3.error.message}`);
  }
  if (lookPecas.length) {
    const r4 = await supabase.from('look_pecas').upsert(lookPecas, { onConflict: 'look_id,peca_id,posicao' });
    if (r4.error) erros.push(`look_pecas: ${r4.error.message}`);
  }
  if (usos.length) {
    const r5 = await supabase.from('uso_looks').upsert(usos, { onConflict: 'id' });
    if (r5.error) erros.push(`uso_looks: ${r5.error.message}`);
  }
  // Remove do servidor o que foi apagado localmente
  const [pCloud, lCloud, uCloud] = await Promise.all([
    supabase.from('pecas').select('id').eq('usuaria_id', userId),
    supabase.from('looks').select('id').eq('usuaria_id', userId),
    supabase.from('uso_looks').select('id').eq('usuaria_id', userId),
  ]);
  const pecasRemovidas = (pCloud.data ?? []).map((r) => r.id).filter((id) => !pecas.some((p) => p.id === id));
  const looksRemovidos = (lCloud.data ?? []).map((r) => r.id).filter((id) => !looks.some((l) => l.id === id));
  const usosRemovidos = (uCloud.data ?? []).map((r) => r.id).filter((id) => !usos.some((u) => u.id === id));

  if (pecasRemovidas.length) {
    await supabase.from('pecas').delete().in('id', pecasRemovidas);
  }
  if (looksRemovidos.length) {
    await supabase.from('looks').delete().in('id', looksRemovidos);
    await supabase.from('uso_looks').delete().in('look_id', looksRemovidos);
  }
  if (usosRemovidos.length) {
    await supabase.from('uso_looks').delete().in('id', usosRemovidos);
  }

  if (erros.length) console.warn('[Veste] Falha ao sincronizar:', erros.join(' | '));
  return atualizado;
}

export async function carregarDoSupabase(userId: string): Promise<AppData | null> {
  if (!supabase) return null;
  const [u, p, l, lp, ul] = await Promise.all([
    supabase.from('usuarias').select('*').eq('id', userId).maybeSingle(),
    supabase.from('pecas').select('*').eq('usuaria_id', userId),
    supabase.from('looks').select('*').eq('usuaria_id', userId),
    supabase.from('look_pecas').select('*'),
    supabase.from('uso_looks').select('*').eq('usuaria_id', userId),
  ]);
  if (u.error || !u.data) return null;

  const usuaria = u.data as UsuariaRow;
  return {
    usuaria: {
      id: userId,
      nome: usuaria.nome,
      foto_perfil: usuaria.foto_perfil ?? null,
      foto_base: usuaria.foto_base,
      estilo: usuaria.estilo,
      cidade: usuaria.cidade,
      latitude: usuaria.latitude,
      longitude: usuaria.longitude,
      medidas: usuaria.medidas ?? undefined,
      plano: usuaria.plano,
      montagens_usadas: usuaria.montagens_usadas,
      mes_cota: usuaria.mes_cota,
      onboarding_concluido: usuaria.onboarding_concluido ?? true,
    },
    pecas: (p.data ?? []) as Peca[],
    looks: (l.data ?? []).map((row) => {
      const look = row as LookRow;
      return {
        ...look,
        camadas: (lp.data ?? [])
          .filter((c) => c.look_id === look.id)
          .map((c) => ({ peca_id: c.peca_id, posicao: c.posicao })),
      };
    }),
    usos: (ul.data ?? []).map((row): UsoLook => ({
      id: row.id,
      look_id: row.look_id,
      data: row.data,
      planejado: row.planejado,
    })),
  };
}
