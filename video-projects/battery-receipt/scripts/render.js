// Deterministic frame renderer for the three.js page. Serves the project over a local HTTP server
// (ES modules do not load from file://), loads src/index.html in Chromium (SwiftShader WebGL),
// calls window.renderFrame(t) per frame and screenshots it as lossless PNG.
// Motion blur: on frames where window.motionAt(t) (camera/subject speed in px per frame) exceeds BLUR_PX,
// the page renders SUBFRAMES sub-times across a 180 deg shutter and averages them (window.renderFrameBlur).
// Usage:
//   node scripts/render.js frames [fps=30] [workers=2]     -> renders/frames/%05d.png
//   node scripts/render.js stills t1 t2 ...                -> renders/previews/still_<t>.png
// Env: OUT (frames dir, default renders/frames), RESUME=1 (keep the dir and skip frames already on disk),
//      SUBFRAMES (default 6 = minimum per blurred frame, scaled up to 3x with speed; 0/1 = off), BLUR_PX (default 10), T_START/T_END (partial range), DSF (device scale).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DSF = +(process.env.DSF || 1);
const SUB = +(process.env.SUBFRAMES ?? 6), BLUR_PX = +(process.env.BLUR_PX || 10);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(p).pipe(r);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));       // port 0 = any free port
  });
}

async function openPage(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF });
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  return page;
}

// renders frame t (with motion blur when fast) and resolves after two animation frames (DOM composited)
async function draw(page, t, fps) {
  return page.evaluate(([t, fps, SUB, BLUR_PX]) => new Promise(r => {
    const m = window.motionAt(t, fps);
    // adaptive: enough sub-frames that each step moves <= ~6 px (no strobing), from SUB up to 3*SUB
    const n = Math.min(SUB * 3, Math.max(SUB, Math.ceil(m * 0.5 / 6)));
    if (SUB > 1 && m > BLUR_PX) window.renderFrameBlur(t, n, 0.5 / fps);   // 180 deg shutter = half a frame
    else window.renderFrame(t);
    requestAnimationFrame(() => requestAnimationFrame(() => r(m)));
  }), [t, fps, SUB, BLUR_PX]);
}

(async () => {
  const mode = process.argv[2] || 'frames';
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/src/index.html`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--disable-gpu-vsync', '--force-color-profile=srgb'] });
  try {
    if (mode === 'stills') {
      const page = await openPage(browser, url);
      const out = path.join(ROOT, 'renders/previews'); fs.mkdirSync(out, { recursive: true });
      for (const ts of process.argv.slice(3)) {
        const t0 = Date.now(); const m = await draw(page, +ts, 30);
        await page.screenshot({ path: path.join(out, `still_${(+ts).toFixed(2)}.png`) });
        console.log(`still ${(+ts).toFixed(2)}  motion ${m.toFixed(1)} px/f  ${(Date.now() - t0)} ms`);
      }
    } else {
      const fps = +(process.argv[3] || 30), workers = +(process.argv[4] || 2);
      const probe = await openPage(browser, url);
      const total = await probe.evaluate(() => window.getTotal()); await probe.close();
      const N = Math.ceil(total * fps);
      const I0 = Math.floor((+process.env.T_START || 0) * fps), I1 = process.env.T_END ? Math.min(N, Math.ceil(+process.env.T_END * fps)) : N;
      const out = path.resolve(ROOT, process.env.OUT || 'renders/frames'), RESUME = process.env.RESUME === '1';
      if (!RESUME && !process.env.T_START && !process.env.T_END) fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      console.log(`total ${total.toFixed(2)}s -> ${N} frames [${I0}, ${I1}), ${workers} workers, subframes ${SUB} above ${BLUR_PX} px/f`);
      let next = I0, done = 0, blurred = 0; const t0 = Date.now();
      await Promise.all(Array.from({ length: workers }, async () => {
        const page = await openPage(browser, url);
        while (true) {
          const i = next++; if (i >= I1) break;
          const fp = path.join(out, String(i).padStart(5, '0') + '.png');
          if (RESUME && fs.existsSync(fp) && fs.statSync(fp).size > 0) { done++; continue; }
          const m = await draw(page, i / fps, fps); if (SUB > 1 && m > BLUR_PX) blurred++;
          await page.screenshot({ path: fp + '.tmp.png' }); fs.renameSync(fp + '.tmp.png', fp);   // atomic: a killed run never leaves a half frame
          if (++done % 60 === 0) console.log(`${done}/${I1 - I0} (${((Date.now() - t0) / 1000).toFixed(0)}s, ${blurred} blurred)`);
        }
        await page.close();
      }));
      // determinism check: re-render one frame on a fresh page and compare bytes
      const vi = Math.min(I1 - 1, I0 + 7), page = await openPage(browser, url);
      await draw(page, 0.5, fps); await draw(page, vi / fps, fps);
      const buf = await page.screenshot(); const ref = fs.readFileSync(path.join(out, String(vi).padStart(5, '0') + '.png'));
      console.log(`determinism frame ${vi}: ${buf.equals(ref) ? 'identical' : 'DIFFERENT bytes'}`);
      fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ fps, total, N, blurred }));
      console.log(`frames done (${blurred} with motion blur)`);
    }
  } finally { await browser.close(); srv.close(); }
})();
