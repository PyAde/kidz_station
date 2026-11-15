import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '../..');
const output = process.env.PREVIEW_OUTPUT || '/tmp/kidz-station-interactive';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright');
await mkdir(output, { recursive: true });
const server = await (await import('vite')).preview({ root: resolve(root, 'frontend'), preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const browser = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = { browser: browser.version(), renderer: 'Chrome headless, WebGL melalui SwiftShader', pages: [], checks: [], pageErrors: [], consoleErrors: [], networkFailures: [], httpErrors: [] };
const origin = 'http://127.0.0.1:4173/';
const originalRoot = resolve(root, 'docs/figma-code-layer/original');
const original = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(originalRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(originalRoot + '/')) { response.writeHead(404).end(); return; }
    const data = await readFile(file);
    const type = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' }[file.split('.').at(-1)] || 'application/octet-stream';
    response.writeHead(200, { 'content-type': type }).end(data);
  } catch { response.writeHead(404).end(); }
});
await new Promise((done) => original.listen(0, '127.0.0.1', done));

async function instrument(page) {
  const data = { terrainTiles: 0, vectorTiles: 0 };
  page.on('pageerror', (error) => report.pageErrors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  page.on('requestfailed', (request) => report.networkFailures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', (response) => { if (response.status() >= 400) report.httpErrors.push({ url: response.url(), status: response.status() }); });
  page.on('response', (response) => {
    if (response.status() !== 200) return;
    if (/tiles\.mapterhorn\.com\/\d+\/\d+\/\d+\.webp/.test(response.url())) data.terrainTiles++;
    if (/tiles\.openfreemap\.org\/planet\/.+\.pbf/.test(response.url())) data.vectorTiles++;
  });
  await page.addInitScript(() => {
    window.__maps = []; window.__mapRemovals = 0;
    let sdk;
    Object.defineProperty(window, 'maplibregl', {
      configurable: true, get() { return sdk; }, set(value) {
        sdk = value;
        const BaseMap = value.Map;
        value.Map = class extends BaseMap {
          constructor(options) { super(options); window.__maps.push(this); }
          remove() { window.__mapRemovals++; return super.remove(); }
        };
      },
    });
    const active = new Set(); window.__activeAnimationFrames = active;
    const request = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => { const id = request((time) => { active.delete(id); callback(time); }); active.add(id); return id; };
    window.cancelAnimationFrame = (id) => { active.delete(id); cancel(id); };
  });
  return data;
}

try {
  for (const [device, width, height] of [['desktop', 1512, 982], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const mapData = await instrument(page);
    await page.goto(origin + '#/');
    await page.getByRole('heading', { name: 'kidz_station', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector('.stage')?.dataset.renderer === 'webgl');
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((image) => image.decode())); });
    assert.equal(await page.locator('.stage button').count(), 0, 'Panel RX-78 tidak lagi menampilkan tombol jeda/aktifkan gerakan');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.rx78-canvas').focus(); await page.keyboard.press('Home');
    const front = await page.locator('.rx78-canvas').screenshot({ path: output + '/' + device + '-head-front.png' });
    assert(front.byteLength > 10000, 'Geometry harus tampak pada canvas');
    await page.screenshot({ path: output + '/' + device + '-hero.png' });
    const geometry = await page.locator('.rx78-canvas').evaluate((canvas) => ({ width: canvas.width, height: canvas.height, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight }));
    report.pages.push({ device, width, height, geometry, frontHash: createHash('sha256').update(front).digest('hex') });

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('.rx78-canvas').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(650);
    // Bekukan render lewat preferensi perangkat tanpa memindahkan pointer.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const turned = await page.locator('.rx78-canvas').screenshot({ path: output + '/' + device + '-head-turned.png' });
    assert.notEqual(createHash('sha256').update(front).digest('hex'), createHash('sha256').update(turned).digest('hex'));
    report.checks.push(device + ': WebGL merender geometry; keyboard mengubah sudut; reduced motion/reset bekerja; tombol jeda dihapus');

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const bounds = await page.locator('.rx78-canvas').boundingBox();
    if (device === 'mobile') {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      const point = { x: bounds.x + bounds.width * .35, y: bounds.y + bounds.height * .5 };
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, id: 1 }] });
      for (let step = 1; step <= 5; step++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x + step * 18, y: point.y, id: 1 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
    } else {
      await page.mouse.move(bounds.x + bounds.width * .45, bounds.y + bounds.height * .5);
      await page.mouse.down();
      await page.mouse.move(bounds.x + bounds.width * .7, bounds.y + bounds.height * .5, { steps: 8 });
      await page.mouse.up();
    }
    await page.waitForTimeout(600);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.rx78-canvas').screenshot({ path: output + '/' + device + '-head-drag.png' });
    await page.locator('.rx78-canvas').focus(); await page.keyboard.press('Home');
    assert.equal(createHash('sha256').update(await page.locator('.rx78-canvas').screenshot()).digest('hex'), createHash('sha256').update(front).digest('hex'));
    report.checks.push(device + ': drag ' + (device === 'mobile' ? 'touch' : 'mouse') + ' bekerja; Home mengembalikan render depan yang sama');

    const reference = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await reference.goto('http://127.0.0.1:' + original.address().port + '/');
    await reference.evaluate(() => document.fonts.ready);
    await reference.locator('#motion').click(); await reference.locator('#gundam-3d').focus(); await reference.keyboard.press('Home');
    const sourceHead = await reference.locator('#gundam-3d').screenshot({ path: output + '/' + device + '-original-head.png' });
    await reference.screenshot({ path: output + '/' + device + '-original-hero.png' });
    report.pages.at(-1).originalGeometry = await reference.locator('#gundam-3d').evaluate((canvas) => ({ width: canvas.width, height: canvas.height, cssWidth: canvas.clientWidth, cssHeight: canvas.clientHeight }));
    report.pages.at(-1).originalFrontHash = createHash('sha256').update(sourceHead).digest('hex');
    assert.deepEqual(report.pages.at(-1).geometry, report.pages.at(-1).originalGeometry);
    assert.equal(report.pages.at(-1).frontHash, report.pages.at(-1).originalFrontHash, 'Render kepala harus identik dengan source pada posisi Home');
    report.checks.push(device + ': screenshot canvas posisi Home identik byte demi byte dengan source asli');
    await reference.close();

    await page.locator('#lokasi').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => ['ready', 'partial', 'fallback'].includes(document.querySelector('.store-layout')?.dataset.mapState), { timeout: 35000 });
    const mapState = await page.locator('.store-layout').getAttribute('data-map-state');
    report.pages.at(-1).mapState = mapState;
    report.pages.at(-1).libraryVersion = await page.evaluate(() => window.maplibregl?.version);
    if (['ready', 'partial'].includes(mapState)) {
      await page.getByRole('button', { name: 'Peta 2D', exact: true }).click();
      await page.waitForFunction(() => Math.abs(window.__maps.at(-1).getPitch()) < 0.01 && window.__maps.at(-1).getTerrain() === null);
      await page.locator('.map-card').screenshot({ path: output + '/' + device + '-map-2d.png' });
      await page.getByRole('button', { name: 'Peta 3D', exact: true }).click();
      await page.waitForFunction(() => window.__maps.at(-1).getPitch() > 45 && window.__maps.at(-1).getTerrain()?.source === 'bali-terrain');
      report.pages.at(-1).terrain = await page.evaluate(() => window.__maps.at(-1).getTerrain());
      for (let i = 0; i < 20 && !mapData.terrainTiles; i++) await page.waitForTimeout(250);
      assert(mapData.terrainTiles > 0 && mapData.vectorTiles > 0, 'Vector map dan DEM harus benar-benar diunduh, bukan sekadar konfigurasi');
      report.pages.at(-1).loadedMapData = { ...mapData };
      report.pages.at(-1).terrainElevationAtSourceBangliAnchor = await page.evaluate(() => window.__maps.at(-1).queryTerrainElevation([115.36, -8.30]));
      await page.locator('.map-card').screenshot({ path: output + '/' + device + '-map-3d.png' });
      report.checks.push(device + ': MapLibre hidup; mode 2D menghapus terrain/pitch; mode 3D memasang terrain asli');
    }
    await page.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
    await page.getByRole('heading', { name: 'Kidz Station Kuta', exact: true }).waitFor();
    assert((await page.getByRole('link', { name: /Cari toko di Google Maps/ }).getAttribute('href')).includes('Kidz%20Station%20Kuta%20Bali'));
    await page.screenshot({ path: output + '/' + device + '-landing-full.png', fullPage: true });
    if (['ready', 'partial'].includes(mapState)) {
      await page.getByRole('button', { name: 'Seluruh Bali', exact: true }).click();
      await page.waitForFunction(() => window.__maps.at(-1).getZoom() < 11);
      // Label Denpasar/Kuta berdekatan pada overview asli; uji akses marker via keyboard.
      await page.getByRole('button', { name: 'Lihat detail area contoh Denpasar, Bali', exact: true }).focus();
      await page.keyboard.press('Enter');
      await page.getByRole('heading', { name: 'Kidz Station Denpasar', exact: true }).waitFor();
      report.checks.push(device + ': marker asli dan reset Seluruh Bali mengubah kamera/informasi');
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.getByRole('link', { name: 'Buka katalog', exact: true }).first().click();
    await page.getByRole('heading', { name: 'Jelajahi mainan', exact: true }).waitFor();
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => window.__activeAnimationFrames.size), 0);
    assert.equal(await page.evaluate(() => window.__mapRemovals), await page.evaluate(() => window.__maps.length));
    report.checks.push(device + ': pilihan area/Google Maps dan katalog lokal bekerja; RAF serta MapLibre dibersihkan setelah pindah halaman');
    await page.close();
  }

  const noWebGL = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await noWebGL.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/i.test(type) ? null : original.call(this, type, ...args); };
  });
  const fallback = await noWebGL.newPage();
  await fallback.goto(origin + '#/');
  await fallback.waitForFunction(() => document.querySelector('.stage')?.dataset.renderer === 'software');
  assert.equal(await fallback.locator('.stage button').count(), 0);
  const painted = await fallback.locator('.rx78-canvas').evaluate((canvas) => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0; for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) count++;
    return count;
  });
  assert(painted > 5000, 'Software fallback harus merasterisasi geometry, bukan canvas kosong');
  await fallback.screenshot({ path: output + '/mobile-software-fallback.png' });
  await fallback.locator('#lokasi').scrollIntoViewIfNeeded();
  await fallback.getByText('WebGL tidak tersedia.', { exact: false }).waitFor();
  await fallback.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
  await fallback.getByRole('heading', { name: 'Kidz Station Kuta', exact: true }).waitFor();
  await fallback.screenshot({ path: output + '/mobile-no-webgl-full.png', fullPage: true });
  report.checks.push('WebGL dinonaktifkan + reduced motion: geometry 3D melalui rasterizer Canvas 2D (' + painted + ' pixel), animasi berhenti, peta statis/area tetap bekerja');
  await noWebGL.close();

  const lost = await browser.newPage({ viewport: { width: 900, height: 800 } });
  await lost.goto(origin + '#/');
  await lost.waitForFunction(() => document.querySelector('.stage')?.dataset.renderer === 'webgl');
  await lost.locator('.rx78-canvas').evaluate((canvas) => canvas.getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
  await lost.waitForFunction(() => document.querySelector('.stage')?.dataset.renderer === 'software');
  await lost.getByRole('link', { name: 'Buka katalog', exact: true }).first().click();
  await lost.getByRole('heading', { name: 'Jelajahi mainan', exact: true }).waitFor();
  report.checks.push('WebGL context loss RX-78 berpindah ke rasterizer asli; katalog tetap dapat dibuka');
  await lost.close();

  const offline = await browser.newPage({ viewport: { width: 900, height: 800 } });
  await offline.route('https://tiles.openfreemap.org/**', (route) => route.abort('internetdisconnected'));
  await offline.route('https://tiles.mapterhorn.com/**', (route) => route.abort('internetdisconnected'));
  await offline.goto(origin + '#/lokasi');
  await offline.getByText('Sebagian data peta belum termuat.', { exact: false }).waitFor();
  await offline.locator('.store-options').getByRole('button', { name: /Kuta/ }).click();
  await offline.getByRole('heading', { name: 'Kidz Station Kuta', exact: true }).waitFor();
  await offline.screenshot({ path: output + '/map-network-error.png', fullPage: true });
  report.checks.push('Jaringan style/terrain gagal: fallback raster, panel area, dan pencarian Google Maps tetap tersedia');
  await offline.close();
  assert.deepEqual(report.pageErrors, []);
  assert.deepEqual(report.httpErrors, []);
  assert.deepEqual(report.consoleErrors, []);
  report.result = 'passed';
} catch (error) { report.result = 'failed'; report.failure = error.stack; process.exitCode = 1; }
finally {
  await writeFile(output + '/report.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  await new Promise((done) => original.close(done));
  await new Promise((done) => server.httpServer.close(done));
}
