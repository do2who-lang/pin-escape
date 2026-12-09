import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Resolves a bundled `require()` PNG module ID or local/remote URI into a
 * string URI that renders reliably inside WebView (iOS/Android) and Web.
 */
export async function resolveBundledImageToUri(moduleId: number | null | undefined): Promise<string | null> {
  if (!moduleId) return null;
  try {
    const asset = Asset.fromModule(moduleId);
    await asset.downloadAsync();
    if (Platform.OS === 'web') {
      return asset.uri || null;
    }
    const localUri = asset.localUri || asset.uri;
    if (!localUri) return null;
    if (localUri.startsWith('http://') || localUri.startsWith('https://') || localUri.startsWith('data:')) {
      return localUri;
    }
    const file = new File(localUri);
    const b64 = await file.base64();
    return `data:image/png;base64,${b64}`;
  } catch {
    return null;
  }
}

export async function normalizeUserImageUri(uri: string | null | undefined): Promise<string | null> {
  if (!uri) return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (Platform.OS !== 'web' && trimmed.startsWith('file://')) {
    try {
      const file = new File(trimmed);
      const b64 = await file.base64();
      const mime = trimmed.toLowerCase().endsWith('.jpg') || trimmed.toLowerCase().endsWith('.jpeg')
        ? 'image/jpeg'
        : 'image/png';
      return `data:${mime};base64,${b64}`;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}
