// iPhone 20 Concept: deterministic frame renderer. Serves the project on a local port (ES modules need http),
// loads src/index.html in headless Chromium (SwiftShader WebGL), calls window.renderFrame(t) per frame and captures
// lossless PNG via CDP Page.captureScreenshot (optimizeForSpeed = faster zlib, still lossless).
// Motion blur: if window.motionAt(t) > BLUR_PX px/frame, the page renders n sub-frames across a 180 deg shutter
// (never across a hard cut) and averages them.
// Usage:
//   node scripts/render.js frames [fps=60] [workers=2]   -> renders/frames/%05d.png (+ meta.json)
//   node scripts/render.js stills t1 t2 ...              -> renders/previews/still_<t>.png
// Env: DSF (device scale, 2 = 3840x2160), SUBFRAMES (min sub-frames, default 4), BLUR_PX (default 10),
//      T_START / T_END (partial range, keeps existing frames), OUT (frames dir)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DSF = +(process.env.DSF || 1), SUB = +(process.env.SUBFRAMES ?? 4), BLUR_PX = +(process.env.BLUR_PX || 10);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };

const serve = () => new Promise(res => {
  const srv = http.createServer((q, r) => {
    const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(p).pipe(r);
  });
  srv.listen(0, '127.0.0.1', () => res(srv));
});

async function openPage(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  const cdp = await page.context().newCDPSession(page);
  return { page, cdp };
}
async function draw({ page }, t, fps) {
  return page.evaluate(([t, fps, SUB, BLUR_PX]) => new Promise(r => {
    const m = window.motionAt(t, fps);
    const n = Math.min(8, Math.max(SUB, Math.ceil(m * 0.5 / 8)));   // 4-8 sub-frames (playbook), each step <= ~8 px where possible
    if (SUB > 1 && m > BLUR_PX) window.renderFrameBlur(t, n, 0.5 / fps, m); else window.renderFrame(t);
    requestAnimationFrame(() => requestAnimationFrame(() => r(m)));
  }), [t, fps, SUB, BLUR_PX]);
}
async function shot({ cdp }, file) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: false, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: DSF } });
  const buf = Buffer.from(data, 'base64');
  if (buf.readUInt32BE(16) !== 1920 * DSF) throw new Error(`capture is ${buf.readUInt32BE(16)} px wide, expected ${1920 * DSF}`);
  if (file) fs.writeFileSync(file, buf); return buf;
}

(async () => {
  const mode = process.argv[2] || 'frames';
  const srv = await serve(), url = `http://127.0.0.1:${srv.address().port}/src/index.html`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    '--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
  try {
    if (mode === 'stills') {
      const P = await openPage(browser, url), out = path.join(ROOT, 'renders/previews'); fs.mkdirSync(out, { recursive: true });
      for (const ts of process.argv.slice(3)) {
        const t0 = Date.now(), m = await draw(P, +ts, 60);
        await shot(P, path.join(out, `still_${(+ts).toFixed(2)}.png`));
        console.log(`still ${(+ts).toFixed(2)}  motion ${m.toFixed(1)} px/f  ${Date.now() - t0} ms`);
      }
    } else {
      const fps = +(process.argv[3] || 60), workers = +(process.argv[4] || 2);
      const pr = await openPage(browser, url); const total = await pr.page.evaluate(() => window.getTotal()); await pr.page.close();
      const N = Math.ceil(total * fps);
      const I0 = Math.floor((+process.env.T_START || 0) * fps), I1 = process.env.T_END ? Math.min(N, Math.ceil(+process.env.T_END * fps)) : N;
      const out = process.env.OUT ? path.resolve(process.env.OUT) : path.join(ROOT, 'renders/frames');
      if (!process.env.T_START && !process.env.T_END && !process.env.SKIP_EXISTING) fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      console.log(`total ${total}s -> ${N} frames [${I0}, ${I1}) @${fps}, DSF ${DSF}, ${workers} workers`);
      let next = I0, done = 0, blurred = 0; const t0 = Date.now();
      await Promise.all(Array.from({ length: workers }, async () => {
        const P = await openPage(browser, url);
        while (true) {
          const i = next++; if (i >= I1) break;
          const f = path.join(out, String(i).padStart(5, '0') + '.png');
          if (process.env.SKIP_EXISTING && fs.existsSync(f)) { done++; continue; }
          const m = await draw(P, i / fps, fps); if (SUB > 1 && m > BLUR_PX) blurred++;
          await shot(P, f);
          if (++done % 60 === 0) console.log(`${done}/${I1 - I0} (${((Date.now() - t0) / 1000).toFixed(0)} s, ${blurred} blurred)`);
        }
        await P.page.close();
      }));
      const vi = Math.min(I1 - 1, I0 + 7), P = await openPage(browser, url);
      await draw(P, 0.5, fps); await draw(P, vi / fps, fps);
      const buf = await shot(P), ref = fs.readFileSync(path.join(out, String(vi).padStart(5, '0') + '.png'));
      console.log(`determinism frame ${vi}: ${buf.equals(ref) ? 'identical' : 'DIFFERENT bytes'}`);
      fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ fps, total, N, blurred, DSF }));
      console.log(`frames done in ${((Date.now() - t0) / 1000).toFixed(0)} s (${blurred} with motion blur)`);
    }
  } finally { await browser.close(); srv.close(); }
})();
