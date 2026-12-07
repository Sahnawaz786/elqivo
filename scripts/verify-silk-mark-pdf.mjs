/**
 * Offline verification for Silk Mark PDF inputs (QR + HTML).
 * Run: node scripts/verify-silk-mark-pdf.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, '.tmp');

const certificate = {
  serialNumber: 'G-40874560',
  verificationUrl: 'http://192.168.1.11:3001/p/demo-slug',
};

function generateSilkMarkQrSvg(verificationUrl) {
  const size = 768;
  const qr = QRCode.create(verificationUrl, { errorCorrectionLevel: 'M' });
  const modules = qr.modules;
  const count = modules.size;
  const margin = 2;
  const total = count + margin * 2;
  const cell = size / total;
  let pathD = '';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!modules.get(row, col)) continue;
      const x = (col + margin) * cell;
      const y = (row + margin) * cell;
      pathD += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path fill="#000000" d="${pathD}"/></svg>`;
}

const SILK_MONOGRAM_PATHS = [
  'M170 176C147 128 132 69 84 47 45 29 18 49 31 81c12 31 61 34 94 34 28 0 37-16 25-32-10-14-40-15-64-5-35 14-55 49-34 75 23 29 75 26 96-8',
  'M170 176c23-48 38-107 86-129 39-18 66 2 53 34-12 31-61 34-94 34-28 0-37-16-25-32 10-14 40-15 64-5 35 14 55 49 34 75-23 29-75 26-96-8',
  'M159 91c-5-34-10-59-27-72-17-13-32-2-27 12 4 12 17 13 25 7',
  'M181 91c5-34 10-59 27-72 17-13 32-2 27 12-4 12-17 13-25 7',
  'M159 93c-1 33 2 62 11 83M181 93c1 33-2 62-11 83',
];

function silkMonogramSvg({ small = false } = {}) {
  const strokeWidth = small ? 9 : 12;
  const className = small ? 'monogram monogram--small' : 'monogram';
  const paths = SILK_MONOGRAM_PATHS.map(
    (d) =>
      `<path d="${d}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${strokeWidth}" />`,
  ).join('');
  return `<svg class="${className}" viewBox="0 0 340 205" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}

const qrSvg = generateSilkMarkQrSvg(certificate.verificationUrl);
const security = Array.from({ length: 5 }, () => silkMonogramSvg({ small: true })).join('');

const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'none';" />
<style>
  body { margin:0; font-family: Georgia, serif; }
  .label { width:445.68pt; height:921.6pt; background:#e9f1ed; padding:6%; box-sizing:border-box; }
  .serial { transform: rotate(-90deg); }
  .qr-frame svg { width: 240px; height: 240px; }
</style></head>
<body>
<article class="label">
  ${silkMonogramSvg()}
  <div>SILK MARK / INDIA</div>
  <div>${security}</div>
  <div class="qr-frame">${qrSvg}</div>
  <p class="serial">${certificate.serialNumber}</p>
</article>
</body></html>`;

fs.mkdirSync(outDir, { recursive: true });
const htmlPath = path.join(outDir, 'silk-mark-preview.html');
const qrPath = path.join(outDir, 'silk-mark-qr.svg');
fs.writeFileSync(htmlPath, html);
fs.writeFileSync(qrPath, qrSvg);

const checks = [
  ['QR svg starts with svg', qrSvg.startsWith('<svg')],
  ['QR contains verification URL modules path', qrSvg.includes('path fill="#000000"')],
  ['HTML has no Google Fonts', !html.includes('fonts.googleapis.com')],
  ['HTML has serial', html.includes(certificate.serialNumber)],
  ['HTML has monogram path', html.includes(SILK_MONOGRAM_PATHS[0])],
  ['HTML has five small monograms', (html.match(/monogram--small/g) || []).length === 5],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}`);
  if (!ok) failed += 1;
}

console.log(`Wrote ${htmlPath}`);
console.log(`Wrote ${qrPath}`);
if (failed) {
  console.error(`Verification failed: ${failed} check(s)`);
  process.exit(1);
}
console.log('Verification OK');
