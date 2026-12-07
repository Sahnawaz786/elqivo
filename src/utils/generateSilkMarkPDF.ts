import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { isGradientSwatch } from '@/constants/textile-colors';
import { getSilkMarkArtworkDataUrls } from '@/utils/silk-mark-assets';
import { generateSilkMarkQrDataUrl } from '@/utils/generateSilkMarkQR';
import { getSilkMarkPdfFontCss } from '@/utils/silk-mark-pdf-fonts';

export type SilkMarkCertificate = {
  serialNumber: string;
  verificationUrl: string;
  productName?: string;
  colorName?: string;
  colorSwatch?: string;
};

/** Official upright label crop, plus a footer band for product name/color. */
export const SILK_MARK_LABEL = {
  width: 570.5,
  height: 1250,
} as const;

export const SILK_MARK_META = {
  height: 280,
  gap: 28,
} as const;

export const SILK_MARK_PAGE = {
  width: SILK_MARK_LABEL.width,
  height: SILK_MARK_LABEL.height + SILK_MARK_META.gap + SILK_MARK_META.height,
} as const;

const PRINT_TIMEOUT_MS = 60000;

const SILK_MARK_LABEL_CSS = `
* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  width: ${SILK_MARK_PAGE.width}pt;
  height: ${SILK_MARK_PAGE.height}pt;
  background: #fff;
  font-family: 'Inter', sans-serif;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

@page {
  size: ${SILK_MARK_PAGE.width}pt ${SILK_MARK_PAGE.height}pt;
  margin: 0;
}

.page {
  width: ${SILK_MARK_PAGE.width}pt;
  height: ${SILK_MARK_PAGE.height}pt;
  overflow: hidden;
  background: #fff;
}

.label {
  position: relative;
  width: 100%;
  height: ${SILK_MARK_LABEL.height}pt;
  overflow: hidden;
  background: #e3e8ee;
}

.label-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  display: block;
}

.qr-code {
  position: absolute;
  top: 66.5%;
  left: 8%;
  width: 70%;
  aspect-ratio: 1;
  object-fit: contain;
  display: block;
}

.serial {
  position: absolute;
  top: 71%;
  left: 76%;
  width: 22%;
  height: 24%;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #090d0c;
  font-family: 'Inter', sans-serif;
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 0.03em;
  white-space: nowrap;
  transform: rotate(-90deg);
  transform-origin: center center;
}

.product-meta {
  margin-top: ${SILK_MARK_META.gap}pt;
  height: ${SILK_MARK_META.height}pt;
  padding: 28pt 24pt 12pt;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 22pt;
  background: #fff;
  border-top: 8pt dotted #89726c;
}

.product-name {
  margin: 0;
  max-width: 100%;
  color: #1c1c18;
  font-family: 'Inter', sans-serif;
  font-size: 48px;
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
  word-break: break-word;
}

.product-color {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14pt;
}

.product-color-swatch {
  width: 140pt;
  height: 72pt;
  border-radius: 12pt;
  border: 2pt solid #dcc1b9;
  flex-shrink: 0;
}

.product-color-name {
  margin: 0;
  color: #55423d;
  font-family: 'Inter', sans-serif;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
}
`;

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out. Force-close the app and try again.`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function buildColorSwatchStyle(swatch: string) {
  if (isGradientSwatch(swatch)) {
    // CSS conic-gradient works in the print WebView for Multi-color.
    return `background: ${swatch};`;
  }
  return `background-color: ${escapeHtml(swatch)};`;
}

function buildProductMetaHtml(certificate: SilkMarkCertificate) {
  const productName = certificate.productName?.trim() ?? '';
  const colorName = certificate.colorName?.trim() ?? '';
  const colorSwatch = certificate.colorSwatch?.trim() || '#DCC1B9';
  if (!productName && !colorName) return '';

  return `
<section class="product-meta" aria-label="Product details">
  ${
    productName
      ? `<p class="product-name">${escapeHtml(productName)}</p>`
      : ''
  }
  ${
    colorName
      ? `<div class="product-color">
    <span class="product-color-swatch" style="${buildColorSwatchStyle(colorSwatch)}" aria-hidden="true"></span>
    <p class="product-color-name">${escapeHtml(colorName)}</p>
  </div>`
      : ''
  }
</section>`;
}

function buildLabelHtml(
  certificate: SilkMarkCertificate,
  qrDataUrl: string,
  templateDataUrl: string,
) {
  return `
<article class="label" aria-label="Silk Mark India certification label">
  <img class="label-art" src="${templateDataUrl}" alt="" />
  <img class="qr-code" src="${qrDataUrl}" alt="Silk Mark verification QR code" />
  <span class="serial">${escapeHtml(certificate.serialNumber.trim())}</span>
</article>
${buildProductMetaHtml(certificate)}`;
}

export async function buildSilkMarkPdfHtml(certificates: SilkMarkCertificate[]) {
  if (!certificates.length) {
    throw new Error('No certificates selected');
  }

  const certificate = certificates[0];
  const serial = certificate.serialNumber.trim();
  const verificationUrl = certificate.verificationUrl.trim();
  if (!serial) throw new Error('Missing certificate serial number');
  if (!verificationUrl) throw new Error('Missing QR verification URL');

  const artwork = await getSilkMarkArtworkDataUrls();
  const fontCss = await getSilkMarkPdfFontCss();
  const qrDataUrl = generateSilkMarkQrDataUrl(verificationUrl);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:;" />
  <style>
${fontCss}
${SILK_MARK_LABEL_CSS}
  </style>
</head>
<body>
  <div class="page">${buildLabelHtml(certificate, qrDataUrl, artwork.templateDataUrl)}</div>
</body>
</html>`;
}

function buildShareFileName(certificates: SilkMarkCertificate[]) {
  const first =
    certificates[0]?.serialNumber?.trim().replace(/[^\w.-]+/g, '_') || 'certificate';
  return `SilkMark-${first}.pdf`;
}

async function writeShareablePdfFromBase64(base64: string, fileName: string) {
  const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!baseDir) {
    throw new Error('No writable directory available for PDF sharing');
  }
  if (!base64.trim()) {
    throw new Error('PDF generation returned empty data');
  }

  const dest = `${baseDir}${fileName}`;
  await FileSystem.deleteAsync(dest, { idempotent: true });
  await FileSystem.writeAsStringAsync(dest, base64, {
    encoding: 'base64',
  });

  const info = await FileSystem.getInfoAsync(dest);
  if (!info.exists || !('size' in info) || !info.size) {
    throw new Error('Failed to save PDF to a shareable location');
  }

  return dest;
}

/**
 * Generate the Silk Mark label PDF and open the native share sheet.
 */
export async function downloadSilkMarkPdf(certificates: SilkMarkCertificate[]) {
  const html = await buildSilkMarkPdfHtml(certificates);

  const file = await withTimeout(
    Print.printToFileAsync({
      html,
      width: SILK_MARK_PAGE.width,
      height: SILK_MARK_PAGE.height,
      base64: true,
    }),
    PRINT_TIMEOUT_MS,
    'PDF generation',
  );

  if (!file?.base64) {
    throw new Error('PDF generation returned no data');
  }

  if (Platform.OS === 'web') {
    return file.uri;
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device');
  }

  const shareUri = await writeShareablePdfFromBase64(
    file.base64,
    buildShareFileName(certificates),
  );

  await Sharing.shareAsync(shareUri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Save Silk Mark certificate PDF',
    UTI: 'com.adobe.pdf',
  });

  return shareUri;
}
