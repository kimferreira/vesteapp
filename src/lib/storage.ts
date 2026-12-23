import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Look, Peca, UsoLook, Usuaria } from '../types';

export interface AppData {
  usuaria: Usuaria;
  pecas: Peca[];
  looks: Look[];
  usos: UsoLook[];
}

const KEY = 'veste:state:v1';

export async function loadData(): Promise<AppData | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed.usuaria || !Array.isArray(parsed.pecas)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveData(data: AppData): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Sem espaço ou modo privado: o app segue funcionando em memória.
  }
}

export async function clearData(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // ignora
  }
}
