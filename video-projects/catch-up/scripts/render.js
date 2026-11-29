// Deterministic frame renderer for the Three.js page. Serves the project over a local HTTP server (ES modules
// do not load from file://), calls window.renderFrame(t, {sub}) per frame, captures PNG frames.
//   node scripts/render.js frames [fps=30] [workers=2]   -> renders/frames/%05d.png (+ meta.json)
//   RESUME=1 skips frames that already exist as complete PNGs (and never wipes renders/frames)
//   node scripts/render.js stills t1 t2 ...             -> renders/previews/still_<t>.png
// Motion blur: frames whose camera moves faster than BLUR_PX (px/frame, from window.motionAt) are rendered as
// SUBFRAMES sub-times across a 180-degree shutter and averaged in-page (float accumulation). Still frames render once.
// Env: SUBFRAMES (default 6, 0/1 = off), BLUR_PX (default 10), T_START/T_END (partial range), DSF (device scale).
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), {execSync} = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SUB = process.env.SUBFRAMES === undefined ? 6 : +process.env.SUBFRAMES;
const BLUR_PX = +(process.env.BLUR_PX || 10);
const DSF = +(process.env.DSF || 1);
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.wav': 'audio/wav'};

function serve() {   // tiny static server on a free port (no caching, no directory listing)
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function openPage(browser, url) {
  const page = await browser.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: DSF});
  page.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text())) console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, {timeout: 180000});
  return page;
}
const frame = (page, t, sub, fps = 30) => page.evaluate(([t, sub, fps]) => new Promise(r => { window.renderFrame(t, {sub, fps}); requestAnimationFrame(() => requestAnimationFrame(r)); }), [t, sub, fps]);

(async () => {
  execSync(`python3 ${path.join(ROOT, 'scripts/sync_vo.py')}`, {stdio: 'inherit'});     // re-time from VO files
  const srv = await serve(); const url = `http://127.0.0.1:${srv.address().port}/src/index.html`;
  const mode = process.argv[2] || 'frames';
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--disable-gpu-vsync']});
  if (mode === 'stills') {
    const page = await openPage(browser, url);
    if (process.env.EVAL) await page.evaluate(process.env.EVAL);
    const out = path.join(ROOT, 'renders/previews'); fs.mkdirSync(out, {recursive: true});
    for (const ts of process.argv.slice(3)) {
      const t = +ts, mv = await page.evaluate(t => window.motionAt(t), t);
      const sub = SUB > 1 && mv > BLUR_PX ? SUB : 1; const t0 = Date.now();
      await frame(page, t, sub);
      await page.screenshot({path: path.join(out, `still_${t.toFixed(2)}.png`)});
      console.log(`still ${t.toFixed(2)} motion ${mv.toFixed(1)}px sub ${sub} ${(Date.now() - t0)}ms`);
    }
  } else {
    const fps = +(process.argv[3] || 30), workers = +(process.argv[4] || 2);
    const probe = await openPage(browser, url);
    const total = await probe.evaluate(() => window.getTotal());
    const N = Math.ceil(total * fps);
    const mv = await probe.evaluate(([N, fps]) => Array.from({length: N}, (_, i) => window.motionAt(i / fps)), [N, fps]);
    await probe.close();
    const subs = mv.map(m => SUB > 1 && m > BLUR_PX ? SUB : 1);
    const I0 = Math.floor((+process.env.T_START || 0) * fps), I1 = process.env.T_END ? Math.ceil(+process.env.T_END * fps) : N;
    const out = path.join(ROOT, 'renders/frames');
    if (!process.env.T_START && !process.env.T_END && !process.env.RESUME) fs.rmSync(out, {recursive: true, force: true});
    fs.mkdirSync(out, {recursive: true});
    console.log(`total ${total.toFixed(2)}s -> ${N} frames, ${workers} workers, ${subs.filter(s => s > 1).length} motion-blurred (x${SUB})`);
    // hand out frames in order of cost so workers finish together
    let next = I0, done = 0; const t0 = Date.now();
    await Promise.all(Array.from({length: workers}, async () => {
      const page = await openPage(browser, url);
      while (true) {
        const i = next++; if (i >= I1) break;
        if (process.env.ONLY_BLURRED && subs[i] <= 1) continue;
        if (process.env.RESUME) {                      // resumable: skip frames already on disk as complete PNGs
          const f = path.join(out, String(i).padStart(5, '0') + '.png');
          if (fs.existsSync(f)) { const b = fs.readFileSync(f); if (b.length > 1000 && b.slice(-8, -4).toString() === 'IEND') { done++; continue; } }
        }
        await frame(page, i / fps, subs[i], fps);
        await page.screenshot({path: path.join(out, String(i).padStart(5, '0') + '.png')});
        if (++done % 30 === 0) console.log(`${done}/${I1 - I0} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      }
      await page.close();
    }));
    fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({fps, total, N, blurred: subs.map((s, i) => s > 1 ? i : -1).filter(i => i >= 0)}));
    console.log('frames done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await browser.close(); srv.close();
})();
