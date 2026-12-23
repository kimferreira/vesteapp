import type { ClimaInfo, CorTag, Estacao, Look, Ocasiao, Peca, Posicao, UsoLook } from '../types';
import { toISODate } from './dates';

export const CATEGORIAS = [
  'Todas', 'Blusas', 'Calças', 'Vestidos', 'Saias', 'Calçados', 'Bolsas', 'Acessórios',
] as const;

export const CORES: { tag: CorTag; hex: string }[] = [
  { tag: 'Ameixa', hex: '#5A2B4E' },
  { tag: 'Rosa', hex: '#E3A3B6' },
  { tag: 'Off-white', hex: '#F1E8DC' },
  { tag: 'Bege', hex: '#D6C0A8' },
  { tag: 'Preto', hex: '#2E2630' },
  { tag: 'Azul', hex: '#5B7796' },
  { tag: 'Terracota', hex: '#B96B56' },
  { tag: 'Dourado', hex: '#C99B4E' },
  { tag: 'Outra', hex: '#B9A9B4' },
];

export const ESTACOES: Estacao[] = ['Todas', 'Primavera', 'Verão', 'Outono', 'Inverno'];
export const OCASIOES: Ocasiao[] = ['Todas', 'Trabalho', 'Festa', 'Casual', 'Viagem'];

export const SLOTS: { posicao: Posicao; label: string }[] = [
  { posicao: 'vestido', label: 'Vestido' },
  { posicao: 'cima', label: 'Parte de cima' },
  { posicao: 'baixo', label: 'Parte de baixo' },
  { posicao: 'calcado', label: 'Calçado' },
  { posicao: 'bolsa', label: 'Bolsa' },
  { posicao: 'acessorio', label: 'Acessório' },
];

export function corTagParaHex(tag: CorTag): string {
  return CORES.find((c) => c.tag === tag)?.hex ?? '#B9A9B4';
}

export function hexParaCorTag(hex: string): CorTag {
  let melhor: CorTag = 'Outra';
  let menor = Infinity;
  const alvo = hexToRgb(hex);
  for (const c of CORES) {
    const d = distanciaCor(alvo, hexToRgb(c.hex));
    if (d < menor) {
      menor = d;
      melhor = c.tag;
    }
  }
  return melhor;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  if (h.length < 6) return [185, 169, 180];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function distanciaCor(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const NEUTROS: CorTag[] = ['Off-white', 'Bege', 'Preto', 'Dourado'];

/** Pontuação de harmonia entre duas cores (0 a 1), sem dependência de IA. */
export function harmonia(a: CorTag, b: CorTag): number {
  if (a === b) return 0.72;
  if (NEUTROS.includes(a) || NEUTROS.includes(b)) return 1;
  if ((a === 'Ameixa' && b === 'Rosa') || (a === 'Rosa' && b === 'Ameixa')) return 0.95;
  if ((a === 'Terracota' && b === 'Bege') || (a === 'Azul' && b === 'Off-white')) return 0.9;
  return 0.6;
}

export function diasSemUso(peca: Peca): number {
  if (!peca.ultimo_uso) return 999;
  const ultimo = new Date(`${peca.ultimo_uso}T12:00:00`);
  const hoje = new Date(`${toISODate(new Date())}T12:00:00`);
  return Math.max(0, Math.round((hoje.getTime() - ultimo.getTime()) / 86400000));
}

export function ehEsquecida(peca: Peca): boolean {
  return diasSemUso(peca) >= 60;
}

export function combinaCom(peca: Peca, todas: Peca[], limite = 4): Peca[] {
  return todas
    .filter((p) => p.id !== peca.id)
    .map((p) => {
      let nota = harmonia(peca.cor, p.cor) * 3;
      if (p.ocasioes.some((o) => peca.ocasioes.includes(o))) nota += 1.5;
      if (p.estacao === peca.estacao || p.estacao === 'Todas' || peca.estacao === 'Todas') nota += 0.8;
      if (p.favorita) nota += 0.2;
      return { p, nota };
    })
    .sort((a, b) => b.nota - a.nota)
    .slice(0, limite)
    .map((x) => x.p);
}

function escolher<T>(itens: T[], sorteado: () => number): T | undefined {
  if (!itens.length) return undefined;
  return itens[Math.floor(sorteado() * itens.length)];
}

/**
 * Monta uma combinação coerente com ocasião, clima e peças esquecidas.
 * `sorteado` injetável permite testar ou variar o resultado.
 */
export function surpreendaMe(
  pecas: Peca[],
  ocasiao: Ocasiao,
  clima?: ClimaInfo | null,
  sorteado: () => number = Math.random,
): Peca[] {
  const disponiveis = pecas.filter(
    (p) => ocasiao === 'Todas' || p.ocasioes.includes(ocasiao) || p.ocasioes.includes('Todas'),
  );
  const base = disponiveis.length >= 3 ? disponiveis : pecas;
  const selecionadas: Peca[] = [];

  const vestidos = base.filter((p) => p.posicao === 'vestido');
  const cimas = base.filter((p) => p.posicao === 'cima');
  const baixos = base.filter((p) => p.posicao === 'baixo');

  // Clima quente favorece vestido; clima frio favorece duas peças + calçado fechado
  const prefersVestido = clima ? clima.temperatura >= 23 : false;
  const usarVestido = vestidos.length > 0 && (prefersVestido || cimas.length === 0 || baixos.length === 0 || sorteado() < 0.4);

  const ranquear = (candidatas: Peca[], anterior?: Peca) =>
    [...candidatas].sort((a, b) => {
      const nota = (p: Peca) =>
        (anterior ? harmonia(anterior.cor, p.cor) * 2 : 0) +
        (ehEsquecida(p) ? 0.7 : 0) +
        (p.favorita ? 0.3 : 0) +
        (clima && clima.temperatura <= 16 && p.estacao === 'Inverno' ? 0.5 : 0) +
        sorteado() * 1.4;
      return nota(b) - nota(a);
    });

  if (usarVestido) {
    const v = escolher(ranquear(vestidos), sorteado);
    if (v) selecionadas.push(v);
  } else {
    const c = escolher(ranquear(cimas), sorteado);
    if (c) selecionadas.push(c);
    const b = escolher(ranquear(baixos.filter((p) => p.posicao === 'baixo'), c), sorteado);
    if (b) selecionadas.push(b);
  }

  for (const posicao of ['calcado', 'bolsa', 'acessorio'] as Posicao[]) {
    const candidatas = base.filter((p) => p.posicao === posicao);
    const anterior = selecionadas[selecionadas.length - 1];
    const chosen = escolher(ranquear(candidatas, anterior).slice(0, 3), sorteado);
    if (chosen) selecionadas.push(chosen);
  }

  return selecionadas;
}

export interface Estatisticas {
  totalPecas: number;
  pecasUsadasNoMes: number;
  percentualUsado: number;
  esquecidas: Peca[];
  totalLooks: number;
  usosNoMes: number;
}

export function calcularEstatisticas(
  pecas: Peca[],
  looks: Look[],
  usos: UsoLook[],
): Estatisticas {
  const mesAtual = toISODate(new Date()).slice(0, 7);
  const usosMes = usos.filter((u) => u.data.startsWith(mesAtual) && !u.planejado);
  const looksDoMes = new Set(usosMes.map((u) => u.look_id));
  const pecasUsadas = new Set<string>();
  for (const look of looks) {
    if (looksDoMes.has(look.id)) {
      look.camadas.forEach((c) => pecasUsadas.add(c.peca_id));
    }
  }
  const esquecidas = pecas.filter(ehEsquecida);
  return {
    totalPecas: pecas.length,
    pecasUsadasNoMes: pecasUsadas.size,
    percentualUsado: pecas.length ? Math.round((pecasUsadas.size / pecas.length) * 100) : 0,
    esquecidas,
    totalLooks: looks.length,
    usosNoMes: usosMes.length,
  };
}

/** Ordem de renderização das camadas no provador virtual. */
export const ORDEM_CAMADAS: Posicao[] = [
  'baixo', 'vestido', 'cima', 'calcado', 'bolsa', 'acessorio',
];
