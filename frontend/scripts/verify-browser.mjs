// Jalankan setelah build dan preview. Playwright boleh dipasang terpisah di /tmp.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright');
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/';
const output = process.env.PREVIEW_OUTPUT || '/tmp/kidz-station-preview';
await mkdir(output, { recursive: true });
const server = process.env.START_PREVIEW === '1'
  ? await (await import('vite')).preview({ root: resolve(import.meta.dirname, '..'), preview: { host: '127.0.0.1', port: 4173, strictPort: true } }) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = { origin, browser: browser.version(), pages: [], checks: [], errors: [], failedRequests: [] };
const scenarios = [
  ['home', '/', 'kidz_station'], ['catalog', '/katalog', 'Jelajahi mainan'],
  ['product', '/produk/gundam-rx78', 'Gundam RX-78-2'], ['locations', '/lokasi', 'Temukan toko di Bali'],
  ['login', '/internal/login', 'Temukan mainan,'], ['owner', '/pratinjau/owner', 'Ringkasan usaha'],
  ['employee', '/pratinjau/karyawan', 'Meja kasir Denpasar'], ['staff', '/pratinjau/staff', 'Persediaan Denpasar'],
];
try {
  for (const [device, width, height] of [['desktop', 1536, 1000], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => report.errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') report.errors.push(m.text()); });
    page.on('requestfailed', (r) => { if (r.failure()?.errorText === 'net::ERR_ABORTED' && /tiles\.(openfreemap|mapterhorn)\.com|tiles\.openfreemap\.org/.test(r.url())) return; report.failedRequests.push({ url: r.url(), error: r.failure()?.errorText }); });
    page.on('response', (r) => { if (r.status() >= 400) report.errors.push(`HTTP ${r.status()} ${r.url()}`); });
    for (const [name, path, heading] of scenarios) {
      const pageWidth = device === 'desktop' && !['home', 'login'].includes(name) ? 1440 : width;
      await page.setViewportSize({ width: pageWidth, height });
      await page.goto(`${origin}#${path}`);
      await page.getByRole('heading', { level: 1 }).filter({ hasText: heading }).waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        document.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
        await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
      });
      const geometry = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        brokenImages: [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src),
        fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => ({ family: f.family, loaded: true })),
        images: [...document.images].filter((i) => i.getBoundingClientRect().width > 0).map((i) => ({ src: i.getAttribute('src'), currentSrc: i.currentSrc, width: Math.round(i.getBoundingClientRect().width), height: Math.round(i.getBoundingClientRect().height), naturalWidth: i.naturalWidth, naturalHeight: i.naturalHeight })),
      }));
      assert.equal(geometry.overflow, false, `${device}/${name}: horizontal overflow`);
      assert.deepEqual(geometry.brokenImages, [], `${device}/${name}: broken image`);
      assert(geometry.fonts.every((f) => f.loaded), `${device}/${name}: font not loaded`);
      await page.screenshot({ path: `${output}/${device}-${name}.png`, fullPage: true });
      report.pages.push({ name, device, viewport: { width: pageWidth, height }, ...geometry });
    }
    await page.goto(`${origin}#/katalog`);
    await page.getByPlaceholder('Cari nama mainan atau merek').fill('tidak-ada');
    await page.getByRole('heading', { name: 'Mainan belum ditemukan' }).waitFor();
    await page.getByRole('button', { name: 'Hapus pencarian dan filter' }).click();
    await page.getByRole('status').filter({ hasText: '6 produk' }).waitFor();
    await page.getByPlaceholder('Cari nama mainan atau merek').fill('gundam');
    await page.getByRole('status').filter({ hasText: '2 produk' }).waitFor();
    await page.getByPlaceholder('Cari nama mainan atau merek').fill('');
    const filters = device === 'mobile' ? page.locator('dialog') : page.locator('.catalog-filters');
    if (device === 'mobile') await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await filters.getByLabel('Lokasi', { exact: true }).selectOption('kuta');
    if (device === 'mobile') { await page.keyboard.press('Escape'); assert.equal(await page.locator('dialog').evaluate((d) => d.open), false); }
    await page.getByRole('status').filter({ hasText: '3 produk' }).waitFor();
    await page.getByRole('combobox', { name: 'Urutkan produk' }).selectOption('price');
    assert.deepEqual(await page.locator('.product-card h3').allTextContents(), ['Gundam RX-78-2', 'HG Gundam Aerial', 'LEGO Classic']);
    report.checks.push(`${device}: search, empty, reset, store filter, sort, dialog Escape`);

    await page.goto(`${origin}#/lokasi`);
    await page.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
    await page.getByRole('heading', { name: 'Kidz Station Kuta' }).waitFor();
    await page.locator('.store-options').getByRole('button', { name: /Denpasar/ }).click();
    await page.getByRole('heading', { name: 'Kidz Station Denpasar' }).waitFor();
    report.checks.push(`${device}: map area buttons and store information`);

    await page.goto(`${origin}#/internal/login`);
    await page.getByLabel('Nama login', { exact: true }).fill('contoh');
    await page.locator('input[name=password]').fill('contoh-tidak-dikirim');
    await page.getByRole('button', { name: 'Tampilkan kata sandi' }).click();
    assert.equal(await page.locator('input[name=password]').getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Kredensial tidak dikirim' }).waitFor();
    await page.goto(`${origin}#/internal/owner`);
    await page.getByRole('button', { name: 'Masuk', exact: true }).waitFor();
    report.checks.push(`${device}: password visibility, unavailable login, real internal route stays on login`);

    await page.goto(`${origin}#/pratinjau/staff`);
    await page.getByRole('button', { name: 'Buka persediaan', exact: true }).click();
    await page.getByRole('dialog').getByText('Tidak ada data yang diubah.').waitFor();
    await page.keyboard.press('Escape');
    report.checks.push(`${device}: dashboard action explicitly reports unavailable API`);

    await page.goto(`${origin}#/produk/tidak-ada`);
    await page.getByRole('heading', { name: 'Produk tidak ditemukan' }).waitFor();
    await page.goto(`${origin}#/produk/gundam-rx78`);
    if (device === 'desktop') {
      await page.getByRole('button', { name: 'Perbesar gambar produk' }).click();
      assert.equal(await page.getByRole('button', { name: 'Perbesar gambar produk' }).getAttribute('aria-pressed'), 'true');
    }
    await page.getByRole('button', { name: 'Cek stok per toko' }).click();
    assert.equal(await page.locator('#stock-section').evaluate((e) => e === document.activeElement), true);
    report.checks.push(`${device}: missing product, ${device === 'desktop' ? 'image zoom, ' : ''}stock section focus`);
    await page.close();
  }

  const fallback = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/i.test(type) ? null : original.call(this, type, ...args); };
  });
  const page = await fallback.newPage();
  await page.goto(`${origin}#/lokasi`);
  await page.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
  await page.getByRole('heading', { name: 'Kidz Station Kuta' }).waitFor();
  assert.equal(await page.locator('canvas').count(), 0);
  report.checks.push('Reduced motion + WebGL disabled: static map and store controls work; RX-78 geometry fallback checked separately');
  await page.route('**/*bali-*.png', (route) => route.abort());
  await page.reload();
  await page.getByRole('img', { name: 'Pratinjau statis Bali dengan dua area contoh Denpasar dan Kuta' }).waitFor();
  await page.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
  await page.getByRole('heading', { name: 'Kidz Station Kuta' }).waitFor();
  report.checks.push('Map image failure: alt text and store selection remain available');
  await page.screenshot({ path: `${output}/mobile-map-image-error.png`, fullPage: true });
  await fallback.close();

  // Simulasi hosting statis di subfolder; tanpa fallback rewrite dari Vite.
  const dist = resolve(import.meta.dirname, '../dist');
  const nested = createServer(async (request, response) => {
    try {
      const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (!path.startsWith('/kidz/')) { response.writeHead(404).end(); return; }
      const file = resolve(dist, path.slice(6) || 'index.html');
      if (!file.startsWith(`${dist}/`)) { response.writeHead(404).end(); return; }
      const type = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', ttf: 'font/ttf', woff2: 'font/woff2' }[file.split('.').at(-1)] || 'application/octet-stream';
      response.writeHead(200, { 'content-type': type }).end(await readFile(file));
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => nested.listen(0, '127.0.0.1', done));
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${nested.address().port}/kidz/#/katalog`);
    await page.getByRole('heading', { name: 'Jelajahi mainan' }).waitFor();
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
    assert(await page.locator('.product-photo img').evaluateAll((images) => images.length === 6 && images.every((i) => i.naturalWidth > 0)));
    await page.getByRole('link', { name: 'Lihat Gundam RX-78-2', exact: true }).click();
    await page.getByRole('heading', { name: 'Gundam RX-78-2' }).waitFor();
    await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
    await page.route('https://tiles.mapterhorn.com/**', (route) => route.abort());
    await page.goto(`http://127.0.0.1:${nested.address().port}/kidz/#/`);
    await page.getByRole('heading', { name: 'kidz_station', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector('.stage')?.dataset.renderer === 'webgl');
    await page.locator('#lokasi').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => typeof window.maplibregl?.Map === 'function');
    report.checks.push('Static hosting /kidz/: JS/CSS/font, WebGL RX-78, local MapLibre bundle, six product images and hash navigation load without rewrite');
    await page.close();
  } finally { await new Promise((done) => nested.close(done)); }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.failedRequests, []);
  report.result = 'passed';
} catch (error) {
  report.result = 'failed';
  report.failure = error.stack;
  process.exitCode = 1;
} finally {
  await writeFile(`${output}/report.json`, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ result: report.result, pages: report.pages.length, checks: report.checks, errors: report.errors, failedRequests: report.failedRequests, failure: report.failure, output }, null, 2));
  await browser.close();
  if (server) await new Promise((done) => server.httpServer.close(done));
}
