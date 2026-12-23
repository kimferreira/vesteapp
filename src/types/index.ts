export type Categoria =
  | 'Blusas'
  | 'Calças'
  | 'Vestidos'
  | 'Saias'
  | 'Calçados'
  | 'Bolsas'
  | 'Acessórios';

export type Posicao = 'cima' | 'baixo' | 'vestido' | 'calcado' | 'bolsa' | 'acessorio';

export type Estacao = 'Primavera' | 'Verão' | 'Outono' | 'Inverno' | 'Todas';

export type Ocasiao = 'Trabalho' | 'Festa' | 'Casual' | 'Viagem' | 'Todas';

export type CorTag =
  | 'Ameixa'
  | 'Rosa'
  | 'Off-white'
  | 'Bege'
  | 'Preto'
  | 'Azul'
  | 'Terracota'
  | 'Dourado'
  | 'Outra';

export interface Usuaria {
  id: string;
  nome: string;
  foto_perfil: string | null;
  foto_base: string | null;
  estilo: string;
  cidade: string;
  medidas?: { altura?: string; busto?: string; cintura?: string; quadril?: string };
  latitude: number;
  longitude: number;
  plano: 'gratuito' | 'premium';
  montagens_usadas: number;
  mes_cota: string;
  onboarding_concluido: boolean;
}

export interface Peca {
  id: string;
  usuaria_id: string;
  foto_original: string;
  foto_sem_fundo: string;
  nome: string;
  categoria: Categoria;
  posicao: Posicao;
  subcategoria?: string;
  cor: CorTag;
  cor_hex: string;
  cores_secundarias: string[];
  estacao: Estacao;
  ocasioes: Ocasiao[];
  marca?: string;
  tamanho?: string;
  preco?: number;
  data_compra?: string;
  favorita: boolean;
  vezes_usada: number;
  ultimo_uso?: string;
  criada_em: string;
  fundo_removido: boolean;
}

export interface LookPeca {
  peca_id: string;
  posicao: Posicao;
}

export interface Look {
  id: string;
  usuaria_id: string;
  nome: string;
  ocasiao: Ocasiao;
  foto_montada?: string;
  /** Composição em camadas usada na prévia sem IA e enquanto o provider não está configurado. */
  camadas: LookPeca[];
  favorito: boolean;
  criado_em: string;
  gerado_com_ia: boolean;
}

export interface UsoLook {
  id: string;
  look_id: string;
  data: string; // YYYY-MM-DD
  planejado: boolean;
}

export interface FiltrosCatalogo {
  busca: string;
  categoria: Categoria | 'Todas';
  cor: CorTag | 'Todas';
  estacao: Estacao | 'Todas';
  ocasiao: Ocasiao | 'Todas';
  favoritos: boolean;
  esquecidas: boolean;
}

export interface ClimaInfo {
  temperatura: number;
  descricao: string;
  icone: 'sol' | 'nuvem' | 'chuva' | 'frio';
  cidade: string;
  origem: 'ao-vivo' | 'estimativa';
}

export interface SugestaoIA {
  categoria: Categoria;
  posicao: Posicao;
  cor: CorTag;
  cor_hex: string;
  estacao: Estacao;
  ocasioes: Ocasiao[];
  nome_sugerido: string;
  confianca: 'ia' | 'heuristica';
}
