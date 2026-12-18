import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const b64 = f => readFileSync(resolve(root, 'keyframes', f)).toString('base64');

const out = `window.ASTRA_PLATES = {
  kf01: "data:image/jpeg;base64,${b64('kf01_awakening.jpg')}",
  kf02: "data:image/jpeg;base64,${b64('kf02_perception.jpg')}",
  kf04: "data:image/jpeg;base64,${b64('kf04_context.jpg')}"
};\n`;

mkdirSync(resolve(root, 'engine'), { recursive: true });
writeFileSync(resolve(root, 'engine/plates.js'), out, 'utf8');
console.log(`plates.js packed: ${(Buffer.byteLength(out) / 1024).toFixed(0)} KB`);
