import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

const templateModule = require('../../assets/images/silk-mark/silk-mark-label-template-pdf.jpg');
const logoModule = require('../../assets/images/silk-mark/silk-mark-logo.png');
const stripModule = require('../../assets/images/silk-mark/silk-security-strip.png');

type AssetBundle = {
  templateDataUrl: string;
  logoDataUrl: string;
  stripDataUrl: string;
};

let cached: AssetBundle | null = null;

async function fileModuleToDataUrl(moduleId: number, mime: string): Promise<string> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) {
    throw new Error('Silk Mark artwork asset URI missing');
  }
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  return `data:${mime};base64,${base64}`;
}

/** Load official SVG-derived label template + crops for PDF/HTML. */
export async function getSilkMarkArtworkDataUrls(): Promise<AssetBundle> {
  if (cached) return cached;
  const [templateDataUrl, logoDataUrl, stripDataUrl] = await Promise.all([
    fileModuleToDataUrl(templateModule as number, 'image/jpeg'),
    fileModuleToDataUrl(logoModule as number, 'image/png'),
    fileModuleToDataUrl(stripModule as number, 'image/png'),
  ]);
  cached = { templateDataUrl, logoDataUrl, stripDataUrl };
  return cached;
}
