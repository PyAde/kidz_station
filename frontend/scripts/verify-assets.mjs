import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { meshes } from '../src/visuals/rx78/geometry.js';

const root = resolve(import.meta.dirname, '../..');
const manifest = JSON.parse(await readFile(resolve(root, 'docs/ASSETS_MANIFEST.json'), 'utf8'));
const listed = new Set();
for (const asset of manifest.assets) {
  assert(!listed.has(asset.path), `Duplikasi: ${asset.path}`);
  listed.add(asset.path);
  const data = await readFile(resolve(root, asset.path));
  assert(data.length > 0, `Kosong: ${asset.path}`);
  assert.equal(data.length, asset.size_bytes, asset.path);
  assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256, asset.path);
  if (asset.format === 'png') {
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', asset.path);
    assert.equal(data.readUInt32BE(16), asset.width, asset.path);
    assert.equal(data.readUInt32BE(20), asset.height, asset.path);
  } else if (asset.format === 'jpeg') assert.equal(data.subarray(0, 2).toString('hex'), 'ffd8', asset.path);
  else if (asset.format === 'svg') assert.match(data.toString(), /<svg\b/, asset.path);
  else if (asset.format === 'ttf') {
    const tags = Array.from({ length: data.readUInt16BE(4) }, (_, i) => data.subarray(12 + i * 16, 16 + i * 16).toString());
    assert(tags.includes('fvar'), `Font harus variabel: ${asset.path}`);
    assert(asset.font_axes.some((axis) => axis.tag === 'wght' && axis.maximum >= 900), asset.path);
    assert(asset.license.path, `Lisensi font hilang: ${asset.path}`);
  } else if (asset.format === 'woff2') assert.equal(data.subarray(0, 4).toString(), 'wOF2', asset.path);
  for (const callsite of asset.used_by) await readFile(resolve(root, callsite));
}
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? walk(resolve(dir, entry.name)) : resolve(dir, entry.name)))).flat();
}
for (const file of await walk(resolve(root, 'frontend/src/assets'))) {
  assert(listed.has(file.slice(root.length + 1)), `Aset belum diinventaris: ${file}`);
}
for (const file of await walk(resolve(root, 'frontend/src'))) {
  if (!/\.(jsx?|css)$/.test(file)) continue;
  if (file.includes('/assets/interactive/')) continue; // Vendor utuh diverifikasi hash; tidak dimodifikasi.
  const source = await readFile(file, 'utf8');
  assert(!/figma\.com\/api\/mcp\/asset|DATABASE_URL|AIVEN_CA_CERT|mysql\+pymysql|https?:\/\/(?:localhost|127\.0\.0\.1)/.test(source), `Referensi sementara/konfigurasi backend: ${file}`);
}
assert.equal(manifest.assets.length, manifest.asset_count);
const original = JSON.parse(await readFile(resolve(root, 'docs/figma-code-layer/SOURCE_MANIFEST.json'), 'utf8'));
for (const entry of original.copied_files) {
  const bytes = await readFile(resolve(root, entry.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, entry.path);
}
const context = {};
runInNewContext(await readFile(resolve(root, 'docs/figma-code-layer/original/geometry.js'), 'utf8'), context);
assert.equal(JSON.stringify(meshes), JSON.stringify(context.RX78.meshes), 'Vertex, normal, face, dan warna harus sama dengan source asli');
console.log(`${original.copied_files.length} source asli utuh; ${meshes.length} mesh RX-78 identik dengan source ZIP.`);
console.log(`${manifest.asset_count} berkas aset/lisensi lulus checksum dan format; ${manifest.integrated_count} aset mempunyai callsite runtime. Tidak ada URL aset Figma sementara atau konfigurasi database dalam sumber frontend.`);
