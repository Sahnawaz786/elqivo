/**
 * Offline HTML preview of SVG-template PDF label.
 * Run: node scripts/render-silk-mark-preview.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const assets = path.join(root, 'assets', 'images', 'silk-mark');
const outDir = path.join(root, '.tmp');

const serial = 'G-04719565';
const verificationUrl = 'http://192.168.1.11:3001/v/G-04719565';

function toDataUrl(fileName, mime) {
  const buf = fs.readFileSync(path.join(assets, fileName));
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function qrDataUrl(url) {
  const size = 768;
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const modules = qr.modules;
  const count = modules.size;
  const margin = 2;
  const total = count + margin * 2;
  const cell = size / total;
  let d = '';
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!modules.get(row, col)) continue;
      const x = (col + margin) * cell;
      const y = (row + margin) * cell;
      d += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path fill="#000000" d="${d}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const template = toDataUrl('silk-mark-label-template-pdf.jpg', 'image/jpeg');
const qr = qrDataUrl(verificationUrl);

const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Silk Mark SVG template preview</title>
  <style>
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:#e8e9eb; padding:24px; font-family: Inter, sans-serif; }
    .frame { width:min(390px,86vw); aspect-ratio:806/1766; box-shadow:0 28px 60px rgba(26,32,29,.15); }
    .label { position:relative; width:100%; height:100%; overflow:hidden; background:#e3e8ee; }
    .label-art { position:absolute; inset:0; width:100%; height:100%; object-fit:fill; }
    .verification { position:absolute; top:69.5%; left:6%; width:88%; height:27%; display:grid; grid-template-columns:32% 68%; align-items:center; justify-items:center; }
    .serial { color:#090d0c; font-size:clamp(16px,4.5vw,22px); font-weight:700; letter-spacing:.03em; white-space:nowrap; transform:rotate(-90deg); }
    .qr-code { width:92%; aspect-ratio:1; object-fit:contain; }
  </style>
</head>
<body>
  <div class="frame">
    <article class="label">
      <img class="label-art" src="${template}" alt="" />
      <section class="verification">
        <span class="serial">${serial}</span>
        <img class="qr-code" src="${qr}" alt="QR" />
      </section>
    </article>
  </div>
</body>
</html>`;

fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'silk-mark-label-preview.html');
fs.writeFileSync(outPath, html);
console.log('Wrote', outPath);
