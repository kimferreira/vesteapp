import { Asset } from 'expo-asset';
import { Platform } from 'react-native';

/**
 * Normaliza a origem da imagem para expo-image em todas as plataformas.
 * No web, o Metro devolve um módulo numérico cujo `uri` não é string;
 * Asset.fromModule resolve para a URL pública do asset.
 */
export function fonteImagem(src: unknown): number | { uri: string } | undefined {
  if (src === null || src === undefined) return undefined;
  if (typeof src === 'string') return { uri: src };
  if (typeof src === 'number') {
    if (Platform.OS === 'web') {
      const asset = Asset.fromModule(src);
      return { uri: asset.uri };
    }
    return src;
  }
  if (typeof src === 'object' && 'uri' in (src as object)) {
    const uri = (src as { uri?: unknown }).uri;
    if (typeof uri === 'string') return { uri };
  }
  return undefined;
}
