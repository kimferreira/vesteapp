import type { Look, Peca, UsoLook, Usuaria } from '../types';
import { addDays, toISODate } from '../lib/dates';

const USER_ID = 'u-principal';
const today = new Date();
const ago = (days: number) => toISODate(addDays(today, -days));

export const baseBodyAsset = require('../../assets/demo/base-body.png');

const img = (name: string) => {
  switch (name) {
    case 'blusa-linho-offwhite.png': return require('../../assets/demo/blusa-linho-offwhite.png');
    case 'blusa-seda-ameixa.png': return require('../../assets/demo/blusa-seda-ameixa.png');
    case 'blusa-rosa-suave.png': return require('../../assets/demo/blusa-rosa-suave.png');
    case 'calca-alfaiataria-preta.png': return require('../../assets/demo/calca-alfaiataria-preta.png');
    case 'calca-jeans-azul.png': return require('../../assets/demo/calca-jeans-azul.png');
    case 'calca-linho-bege.png': return require('../../assets/demo/calca-linho-bege.png');
    case 'vestido-midi-ameixa.png': return require('../../assets/demo/vestido-midi-ameixa.png');
    case 'vestido-floral-rosa.png': return require('../../assets/demo/vestido-floral-rosa.png');
    case 'saia-plissada-terracota.png': return require('../../assets/demo/saia-plissada-terracota.png');
    case 'saia-midi-preta.png': return require('../../assets/demo/saia-midi-preta.png');
    case 'scarpin-nude.png': return require('../../assets/demo/scarpin-nude.png');
    case 'bota-preta.png': return require('../../assets/demo/bota-preta.png');
    case 'bolsa-ameixa.png': return require('../../assets/demo/bolsa-ameixa.png');
    case 'bolsa-palha.png': return require('../../assets/demo/bolsa-palha.png');
    case 'colar-dourado.png': return require('../../assets/demo/colar-dourado.png');
    default: return require('../../assets/demo/blusa-linho-offwhite.png');
  }
};

type SeedPeca = Omit<Peca, 'usuaria_id' | 'criada_em' | 'fundo_removido'>;

const rawPecas: SeedPeca[] = [
  {
    id: 'p-01', foto_original: img('blusa-linho-offwhite.png'), foto_sem_fundo: img('blusa-linho-offwhite.png'),
    nome: 'Blusa de linho off-white', categoria: 'Blusas', posicao: 'cima', cor: 'Off-white', cor_hex: '#F1E8DC',
    cores_secundarias: [], estacao: 'Verão', ocasioes: ['Trabalho', 'Casual', 'Viagem'], marca: 'Zara', tamanho: 'M',
    preco: 189, data_compra: ago(140), favorita: true, vezes_usada: 9, ultimo_uso: ago(3),
  },
  {
    id: 'p-02', foto_original: img('blusa-seda-ameixa.png'), foto_sem_fundo: img('blusa-seda-ameixa.png'),
    nome: 'Blusa de seda ameixa', categoria: 'Blusas', posicao: 'cima', cor: 'Ameixa', cor_hex: '#6E375F',
    cores_secundarias: ['#F0D5DE'], estacao: 'Outono', ocasioes: ['Trabalho', 'Festa'], marca: 'Farm', tamanho: 'M',
    preco: 349, data_compra: ago(95), favorita: true, vezes_usada: 5, ultimo_uso: ago(12),
  },
  {
    id: 'p-03', foto_original: img('blusa-rosa-suave.png'), foto_sem_fundo: img('blusa-rosa-suave.png'),
    nome: 'Camisa rosa suave', categoria: 'Blusas', posicao: 'cima', cor: 'Rosa', cor_hex: '#E7B4C2',
    cores_secundarias: [], estacao: 'Primavera', ocasioes: ['Casual', 'Trabalho'], marca: 'Renner', tamanho: 'P',
    preco: 129, data_compra: ago(210), favorita: false, vezes_usada: 3, ultimo_uso: ago(48),
  },
  {
    id: 'p-04', foto_original: img('calca-alfaiataria-preta.png'), foto_sem_fundo: img('calca-alfaiataria-preta.png'),
    nome: 'Calça de alfaiataria preta', categoria: 'Calças', posicao: 'baixo', cor: 'Preto', cor_hex: '#2E2630',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Trabalho', 'Festa'], marca: 'Amaro', tamanho: '40',
    preco: 299, data_compra: ago(180), favorita: true, vezes_usada: 14, ultimo_uso: ago(1),
  },
  {
    id: 'p-05', foto_original: img('calca-jeans-azul.png'), foto_sem_fundo: img('calca-jeans-azul.png'),
    nome: 'Jeans reto azul médio', categoria: 'Calças', posicao: 'baixo', cor: 'Azul', cor_hex: '#5B7796',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Casual', 'Viagem'], marca: 'Levi’s', tamanho: '40',
    preco: 420, data_compra: ago(300), favorita: false, vezes_usada: 18, ultimo_uso: ago(5),
  },
  {
    id: 'p-06', foto_original: img('calca-linho-bege.png'), foto_sem_fundo: img('calca-linho-bege.png'),
    nome: 'Calça de linho bege', categoria: 'Calças', posicao: 'baixo', cor: 'Bege', cor_hex: '#D6C0A8',
    cores_secundarias: [], estacao: 'Verão', ocasioes: ['Casual', 'Viagem', 'Trabalho'], marca: 'Zara', tamanho: 'M',
    preco: 239, data_compra: ago(62), favorita: false, vezes_usada: 2, ultimo_uso: ago(41),
  },
  {
    id: 'p-07', foto_original: img('vestido-midi-ameixa.png'), foto_sem_fundo: img('vestido-midi-ameixa.png'),
    nome: 'Vestido midi ameixa', categoria: 'Vestidos', posicao: 'vestido', cor: 'Ameixa', cor_hex: '#5A2B4E',
    cores_secundarias: ['#EBC9D5'], estacao: 'Outono', ocasioes: ['Festa', 'Trabalho'], marca: 'Farm', tamanho: 'M',
    preco: 589, data_compra: ago(75), favorita: true, vezes_usada: 4, ultimo_uso: ago(18),
  },
  {
    id: 'p-08', foto_original: img('vestido-floral-rosa.png'), foto_sem_fundo: img('vestido-floral-rosa.png'),
    nome: 'Vestido floral rosa', categoria: 'Vestidos', posicao: 'vestido', cor: 'Rosa', cor_hex: '#D98CA3',
    cores_secundarias: ['#FBEAF0'], estacao: 'Primavera', ocasioes: ['Casual', 'Festa', 'Viagem'], marca: 'Animale', tamanho: 'P',
    preco: 459, data_compra: ago(240), favorita: false, vezes_usada: 6, ultimo_uso: ago(67),
  },
  {
    id: 'p-09', foto_original: img('saia-plissada-terracota.png'), foto_sem_fundo: img('saia-plissada-terracota.png'),
    nome: 'Saia plissada terracota', categoria: 'Saias', posicao: 'baixo', cor: 'Terracota', cor_hex: '#B96B56',
    cores_secundarias: [], estacao: 'Outono', ocasioes: ['Casual', 'Trabalho'], marca: 'Renner', tamanho: 'M',
    preco: 179, data_compra: ago(152), favorita: false, vezes_usada: 1, ultimo_uso: ago(130),
  },
  {
    id: 'p-10', foto_original: img('saia-midi-preta.png'), foto_sem_fundo: img('saia-midi-preta.png'),
    nome: 'Saia midi preta', categoria: 'Saias', posicao: 'baixo', cor: 'Preto', cor_hex: '#342B33',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Trabalho', 'Festa'], marca: 'Amaro', tamanho: '40',
    preco: 259, data_compra: ago(110), favorita: true, vezes_usada: 7, ultimo_uso: ago(9),
  },
  {
    id: 'p-11', foto_original: img('scarpin-nude.png'), foto_sem_fundo: img('scarpin-nude.png'),
    nome: 'Scarpin nude', categoria: 'Calçados', posicao: 'calcado', cor: 'Bege', cor_hex: '#C99B87',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Trabalho', 'Festa'], marca: 'Schutz', tamanho: '37',
    preco: 499, data_compra: ago(260), favorita: true, vezes_usada: 11, ultimo_uso: ago(3),
  },
  {
    id: 'p-12', foto_original: img('bota-preta.png'), foto_sem_fundo: img('bota-preta.png'),
    nome: 'Bota de salto preta', categoria: 'Calçados', posicao: 'calcado', cor: 'Preto', cor_hex: '#332A31',
    cores_secundarias: [], estacao: 'Inverno', ocasioes: ['Festa', 'Trabalho'], marca: 'Arezzo', tamanho: '37',
    preco: 629, data_compra: ago(190), favorita: false, vezes_usada: 4, ultimo_uso: ago(54),
  },
  {
    id: 'p-13', foto_original: img('bolsa-ameixa.png'), foto_sem_fundo: img('bolsa-ameixa.png'),
    nome: 'Bolsa estruturada ameixa', categoria: 'Bolsas', posicao: 'bolsa', cor: 'Ameixa', cor_hex: '#633150',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Trabalho', 'Festa'], marca: 'Arezzo', tamanho: 'Único',
    preco: 549, data_compra: ago(88), favorita: true, vezes_usada: 8, ultimo_uso: ago(3),
  },
  {
    id: 'p-14', foto_original: img('bolsa-palha.png'), foto_sem_fundo: img('bolsa-palha.png'),
    nome: 'Bolsa de palha', categoria: 'Bolsas', posicao: 'bolsa', cor: 'Bege', cor_hex: '#D9BE97',
    cores_secundarias: [], estacao: 'Verão', ocasioes: ['Casual', 'Viagem'], marca: 'Zara', tamanho: 'Único',
    preco: 199, data_compra: ago(160), favorita: false, vezes_usada: 0, ultimo_uso: undefined,
  },
  {
    id: 'p-15', foto_original: img('colar-dourado.png'), foto_sem_fundo: img('colar-dourado.png'),
    nome: 'Colar dourado delicado', categoria: 'Acessórios', posicao: 'acessorio', cor: 'Dourado', cor_hex: '#C99B4E',
    cores_secundarias: [], estacao: 'Todas', ocasioes: ['Trabalho', 'Festa', 'Casual'], marca: 'Vivara', tamanho: 'Único',
    preco: 389, data_compra: ago(320), favorita: true, vezes_usada: 12, ultimo_uso: ago(2),
  },
];

export const seedUsuaria: Usuaria = {
  id: USER_ID,
  nome: 'Marina',
  foto_perfil: null,
  foto_base: baseBodyAsset,
  estilo: 'Elegante e minimalista',
  cidade: 'São Paulo',
  latitude: -23.55,
  longitude: -46.63,
  plano: 'gratuito',
  montagens_usadas: 2,
  mes_cota: toISODate(new Date()).slice(0, 7),
  onboarding_concluido: true,
};

export const seedPecas: Peca[] = rawPecas.map((p, i) => ({
  ...p,
  usuaria_id: USER_ID,
  criada_em: ago(320 - i * 8),
  fundo_removido: true,
}));

export const seedLooks: Look[] = [
  {
    id: 'l-01', usuaria_id: USER_ID, nome: 'Terça de trabalho', ocasiao: 'Trabalho',
    camadas: [
      { peca_id: 'p-01', posicao: 'cima' },
      { peca_id: 'p-04', posicao: 'baixo' },
      { peca_id: 'p-11', posicao: 'calcado' },
      { peca_id: 'p-13', posicao: 'bolsa' },
      { peca_id: 'p-15', posicao: 'acessorio' },
    ],
    favorito: true, criado_em: ago(3), gerado_com_ia: true,
  },
  {
    id: 'l-02', usuaria_id: USER_ID, nome: 'Jantar de sábado', ocasiao: 'Festa',
    camadas: [
      { peca_id: 'p-07', posicao: 'vestido' },
      { peca_id: 'p-11', posicao: 'calcado' },
      { peca_id: 'p-13', posicao: 'bolsa' },
      { peca_id: 'p-15', posicao: 'acessorio' },
    ],
    favorito: true, criado_em: ago(18), gerado_com_ia: true,
  },
  {
    id: 'l-03', usuaria_id: USER_ID, nome: 'Dia leve no parque', ocasiao: 'Casual',
    camadas: [
      { peca_id: 'p-03', posicao: 'cima' },
      { peca_id: 'p-05', posicao: 'baixo' },
      { peca_id: 'p-12', posicao: 'calcado' },
      { peca_id: 'p-14', posicao: 'bolsa' },
    ],
    favorito: false, criado_em: ago(40), gerado_com_ia: false,
  },
];

export const seedUsos: UsoLook[] = [
  { id: 'u-01', look_id: 'l-01', data: ago(3), planejado: false },
  { id: 'u-02', look_id: 'l-02', data: ago(18), planejado: false },
  { id: 'u-03', look_id: 'l-03', data: ago(40), planejado: false },
  { id: 'u-04', look_id: 'l-01', data: toISODate(addDays(today, 2)), planejado: true },
];
