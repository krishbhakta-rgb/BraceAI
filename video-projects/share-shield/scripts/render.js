// Deterministic frame renderer: loads src/index.html, calls renderFrame(t) per frame,
// screenshots with Chromium, writes JPEG frames. Usage:
//   node scripts/render.js frames  [fps=30] [workers=4]        -> renders/frames/%05d.jpg
//   node scripts/render.js stills  t1 t2 t3 ...                 -> renders/previews/still_<t>.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'src/index.html');
const TIMING = path.join(ROOT, 'assets/audio/timing_final.json');

const DSF = +(process.env.DSF || 1);
async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DSF });
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto(URL);
  await page.waitForFunction(() => window.__ready === true);
  if (fs.existsSync(TIMING)) await page.evaluate(j => window.setTiming(j), JSON.parse(fs.readFileSync(TIMING, 'utf8')));
  return page;
}

(async () => {
  const mode = process.argv[2] || 'frames';
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb', '--force-gpu-mem-available-mb=8192'] });
  if (mode === 'stills') {
    const page = await openPage(browser);
    const out = path.join(ROOT, 'renders/previews'); fs.mkdirSync(out, { recursive: true });
    for (const ts of process.argv.slice(3)) {
      await page.evaluate(t => new Promise(r => { window.renderFrame(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), +ts);
      await page.screenshot({ path: path.join(out, `still_${(+ts).toFixed(2)}.png`) });
    }
    console.log('stills done');
  } else {
    const fps = +(process.argv[3] || 30), workers = +(process.argv[4] || 4);
    const probe = await openPage(browser);
    const total = await probe.evaluate(() => window.getTotal()); await probe.close();
    const N = Math.ceil(total * fps);
    const I0 = Math.floor((+process.env.T_START || 0) * fps), I1 = process.env.T_END ? Math.ceil(+process.env.T_END * fps) : N;
    const out = path.join(ROOT, 'renders/frames'); if (!process.env.T_START) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    console.log(`total ${total.toFixed(2)}s -> ${N} frames, ${workers} workers`);
    let next = I0, done = 0; const t0 = Date.now();
    await Promise.all(Array.from({ length: workers }, async () => {
      const page = await openPage(browser);
      while (true) {
        const i = next++; if (i >= I1) break;
        await page.evaluate(t => new Promise(r => { window.renderFrame(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), i / fps);
        await page.screenshot({ path: path.join(out, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: +(process.env.JPGQ || 95) });
        if (++done % 150 === 0) console.log(`${done}/${N} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      }
      await page.close();
    }));
    fs.writeFileSync(path.join(ROOT, 'renders/frames/meta.json'), JSON.stringify({ fps, total, N }));
    console.log('frames done');
  }
  await browser.close();
})();
