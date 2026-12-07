import QRCode from 'qrcode';

/**
 * Build a high-resolution QR SVG for Silk Mark verification.
 * Uses QRCode.create (pure JS matrix) — avoids canvas / browser toDataURL.
 */
export function generateSilkMarkQrSvg(verificationUrl: string): string {
  const url = verificationUrl.trim();
  if (!url) {
    throw new Error('Missing QR verification URL');
  }

  const size = 768;
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const modules = qr.modules;
  const count = modules.size;
  const margin = 2;
  const total = count + margin * 2;
  const cell = size / total;

  let path = '';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!modules.get(row, col)) continue;
      const x = (col + margin) * cell;
      const y = (row + margin) * cell;
      path += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
    }
  }

  // Match label paper tone so the QR blends into the certificate background.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#e3e8ee"/><path fill="#111513" d="${path}"/></svg>`;
}

/**
 * Same QR as SVG, encoded for use as an <img src> data URL when needed.
 */
export function generateSilkMarkQrDataUrl(verificationUrl: string): string {
  const svg = generateSilkMarkQrSvg(verificationUrl);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
