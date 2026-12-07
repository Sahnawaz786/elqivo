import { Inter_700Bold } from '@expo-google-fonts/inter';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

type FontFace = {
  family: string;
  weight: number;
  module: number;
};

// Label PDF only uses Inter 700 for the serial — skip unused faces to keep print HTML small.
const FONT_FACES: FontFace[] = [
  { family: 'Inter', weight: 700, module: Inter_700Bold },
];

let cachedFontCss: string | null = null;

async function fontToBase64(moduleId: number): Promise<string | null> {
  try {
    const asset = Asset.fromModule(moduleId);
    await asset.downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    if (!uri) return null;
    return FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  } catch (error) {
    console.warn('Silk Mark font embed failed:', error);
    return null;
  }
}

/**
 * Build @font-face CSS with locally embedded TTFs.
 * Avoids Google Fonts network loads that hang expo-print on Android.
 */
export async function getSilkMarkPdfFontCss(): Promise<string> {
  if (cachedFontCss != null) return cachedFontCss;

  const chunks: string[] = [];
  for (const face of FONT_FACES) {
    const base64 = await fontToBase64(face.module);
    if (!base64) continue;
    chunks.push(`@font-face {
  font-family: '${face.family}';
  font-style: normal;
  font-weight: ${face.weight};
  src: url(data:font/ttf;base64,${base64}) format('truetype');
}`);
  }

  cachedFontCss = chunks.join('\n');
  return cachedFontCss;
}
