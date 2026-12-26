// Minimal DIN 5008 letter-in-window-envelope icon for de-kuendigung.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function insideRoundRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(rx + rw - rad, x));
  const cy = Math.max(ry + rad, Math.min(ry + rh - rad, y));
  return Math.hypot(x - cx, y - cy) <= rad;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const padX = n * 0.21;
  const padY = n * 0.14;
  const w = n - padX * 2;
  const h = n - padY * 2;
  const rad = n * 0.04;

  // DIN 5008 address window rectangle inside the sheet
  const winX = padX + w * 0.11;
  const winY = padY + h * 0.22;
  const winW = w * 0.48;
  const winH = h * 0.20;

  // Body lines below window
  const lineX = padX + w * 0.11;
  const lineW1 = w * 0.78;
  const lineW2 = w * 0.62;
  const lineW3 = w * 0.70;
  const lineH = Math.max(2, n * 0.032);

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = 0x345747; // deep forest green background
      if (insideRoundRect(px, py, padX, padY, w, h, rad)) {
        color = 0xf5f3ec; // warm paper sheet
        const inWindow = insideRoundRect(px, py, winX, winY, winW, winH, n * 0.02);
        const inLine1 = px >= lineX && px <= lineX + lineW1 && py >= padY + h * 0.54 && py <= padY + h * 0.54 + lineH;
        const inLine2 = px >= lineX && px <= lineX + lineW2 && py >= padY + h * 0.65 && py <= padY + h * 0.65 + lineH;
        const inLine3 = px >= lineX && px <= lineX + lineW3 && py >= padY + h * 0.76 && py <= padY + h * 0.76 + lineH;
        if (inWindow) color = 0x345747;
        else if (inLine1 || inLine2 || inLine3) color = 0x6c7c73;
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
