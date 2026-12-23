import type { ClimaInfo } from '../types';

const WMO: Record<number, { descricao: string; icone: ClimaInfo['icone'] }> = {
  0: { descricao: 'Céu limpo', icone: 'sol' },
  1: { descricao: 'Parcialmente nublado', icone: 'sol' },
  2: { descricao: 'Nublado', icone: 'nuvem' },
  3: { descricao: 'Encoberto', icone: 'nuvem' },
  45: { descricao: 'Neblina', icone: 'nuvem' },
  51: { descricao: 'Garoa', icone: 'chuva' },
  61: { descricao: 'Chuva leve', icone: 'chuva' },
  63: { descricao: 'Chuva', icone: 'chuva' },
  65: { descricao: 'Chuva forte', icone: 'chuva' },
  71: { descricao: 'Frio', icone: 'frio' },
  80: { descricao: 'Pancadas de chuva', icone: 'chuva' },
  95: { descricao: 'Tempestade', icone: 'chuva' },
};

export function sugestaoPorTemperatura(temp: number): string {
  if (temp >= 28) return 'Tecidos leves e cores claras';
  if (temp >= 22) return 'Linho, algodão e sandálias';
  if (temp >= 16) return 'Camadas leves e calçado fechado';
  if (temp >= 11) return 'Alfaiataria e uma segunda pele';
  return 'Camadas quentes e bota';
}

export async function buscarClima(
  latitude: number,
  longitude: number,
  cidade: string,
): Promise<ClimaInfo> {
  const fallback = (): ClimaInfo => {
    // Estimativa sazonal para o hemisfério sul quando não há rede
    const mes = new Date().getMonth();
    const temperatura = mes >= 11 || mes <= 2 ? 27 : mes >= 5 && mes <= 7 ? 17 : 22;
    return { temperatura, descricao: 'Estimativa do dia', icone: 'sol', cidade, origem: 'estimativa' };
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,weather_code&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback();
    const json = (await res.json()) as { current?: { temperature_2m?: number; weather_code?: number } };
    const temperatura = Math.round(json.current?.temperature_2m ?? 0);
    if (!temperatura) return fallback();
    const info = WMO[json.current?.weather_code ?? 0] ?? { descricao: 'Agradável', icone: 'nuvem' as const };
    return { temperatura, ...info, cidade, origem: 'ao-vivo' };
  } catch {
    return fallback();
  }
}
