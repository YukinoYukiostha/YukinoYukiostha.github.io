// Cek cepat index.html: anchor, file lokal, alt gambar, isi wajib, teks terlarang.
// Jalankan: node tools/check-site.mjs
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'index.html');
if (!existsSync(file)) {
  console.error('FAIL: index.html belum ada');
  process.exit(1);
}
const html = readFileSync(file, 'utf8');
const problems = [];

const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const [, id] of html.matchAll(/href="#([^"]*)"/g)) {
  if (id && !ids.has(id)) problems.push(`anchor #${id} tidak punya elemen`);
}

for (const [, url] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(url)) continue;
  if (!existsSync(join(root, url.split('?')[0]))) problems.push(`file lokal hilang: ${url}`);
}

for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
  if (!/\salt="[^"]+"/.test(tag)) problems.push(`gambar tanpa alt: ${tag.slice(0, 60)}`);
}

const required = [
  'dimasefendi240@gmail.com',
  'https://si-pakar-virid.vercel.app',
  'https://github.com/YukinoYukiostha/SiPakar',
  'https://www.linkedin.com/in/dimas-efendi',
  'https://github.com/YukinoYukiostha"',
  'STMIK Pontianak',
  'Certainty Factor',
  'Forward Chaining',
];
for (const text of required) if (!html.includes(text)) problems.push(`isi wajib tidak ada: ${text}`);

const banned = [/example\.com/i, /1234/, /lorem/i, /TODO/, /\b10\+/, /95%/, /81251000059/];
for (const re of banned) if (re.test(html)) problems.push(`teks terlarang ada: ${re}`);

if (problems.length) {
  console.error(`FAIL (${problems.length}):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log('OK');
