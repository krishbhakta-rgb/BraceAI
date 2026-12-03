// iPhone 20 Concept: single source of truth for timing (the page AND scripts/mix.py + synth_music.py via node).
// VO-led: line durations and word times come from src/vo_data.js (scripts/vo_sync.py: real files or estimates).
// Every scene cut snaps to the 8th-note grid of the 120 BPM bed (0.25 s) and is computed from its 8th index.
// Text holds = max(voice, letters / 15 + 1.5 s) while the camera may keep moving underneath (text stays still).
(function (root) {
const VO = (typeof module !== 'undefined' && typeof require !== 'undefined') ? require('./vo_data.js') : root.VO_DATA;
const BPM = 120, E8 = 60 / BPM / 2;
const g8 = t => Math.ceil(t / E8 - 1e-6);
const at8 = i => +(i * E8).toFixed(4);
const read = s => s.replace(/[^A-Za-z0-9%~]/g, '').length / 15 + 1.5;
const LS = {}, LE = k => +(LS[k] + VO[k].d).toFixed(3);
const W = (k, i) => +(LS[k] + VO[k].w[Math.min(i, VO[k].w.length - 1)][1]).toFixed(3);
const WE = (k, i) => +(LS[k] + VO[k].w[Math.min(i, VO[k].w.length - 1)][2]).toFixed(3);
const TL = { BPM, E8, cuts: {} };
const cut = (name, t) => { const i = g8(t); TL.cuts[name] = i; return at8(i); };
const GAP = 0.12;

// labels (on-screen copy, also used for read floors)
TL.text = {
  title: 'iPhone 20', titleSub: 'the rumoured one',
  l1: 'Four curved edges', l1s: 'about 1 mm of border',
  l2: 'Camera under the screen', l2s: 'Face ID too',
  l3: 'Solid-state buttons',
  l4: 'All glass, one thin band',
  l5: '6,000 mAh', l5s: 'supposedly',
  e1: 'iPhone 20, imagined', e2: 'Would you buy it?', e3: 'Concept based on online rumours. Not affiliated with Apple.',
};
const X = TL.text, rd = (...k) => read(k.map(x => X[x]).join(''));

// ---------- S1 hook: light runs the curved edge (macro), crash pull-out to the hero, title ----------
LS.L1 = 0.30;
TL.crashOut = cut('crashOut', 0.95);
TL.CR = 0.55;
TL.titleIn = TL.crashOut + 0.32;
// ---------- S2 curved display ----------
TL.subIn = +(W('L1', 5) - 0.05).toFixed(3);       // 'the rumoured one' rises on "Well,"
TL.crashIn = cut('crashIn', Math.max(LE('L1') + 0.05, TL.titleIn + rd('title'), TL.subIn + rd('titleSub')));
TL.CI = 0.42;
TL.l1In = TL.crashIn + TL.CI - 0.06;
LS.L2 = +(TL.crashIn + 0.16).toFixed(3);
LS.L3 = +(LE('L2') + GAP).toFixed(3);
TL.ramp = cut('ramp', Math.max(LE('L2') - 0.2, TL.l1In + 0.9));
TL.RAMP = 1.5;                                   // fast -> slow-mo -> fast slide down the side edge
// ---------- S3 no island, camera under the screen ----------
TL.l1sIn = TL.ramp + 0.35;                       // '1 mm' callout lands in the slow-mo part of the slide
TL.punchTop = cut('punchTop', Math.max(LE('L3') + 0.02, TL.l1In + rd('l1'), TL.l1sIn + rd('l1s'), TL.ramp + TL.RAMP));
TL.PT = 0.5;
TL.l2In = TL.punchTop + TL.PT - 0.04;
LS.L4 = +(TL.punchTop + 0.22).toFixed(3);
TL.ring = +(W('L4', 5) - 0.05).toFixed(3);       // ring reveal on "camera"
TL.fidIn = +(W('L4', 4) - 0.1).toFixed(3);         // 'Face ID too' lands on "The camera...", the ring follows on "camera"
// ---------- S4 buttonless edge: orbit ----------
TL.orbit = cut('orbit', Math.max(LE('L4') - 0.05, TL.l2In + rd('l2'), TL.fidIn + read(X.l2s)));
TL.ORB = 1.25;
TL.l3In = TL.orbit + TL.ORB - 0.3;
LS.L5 = +(TL.orbit + 0.3).toFixed(3);
TL.press = [W('L5', 1) + 0.05, W('L5', 5) - 0.02, WE('L5', 6) + 0.25].map(x => +x.toFixed(3));
// ---------- S5 burst: whip to the back, capsule macro, band macro, exploded layers ----------
TL.whip1 = cut('whip1', Math.max(LE('L5') + 0.02, TL.l3In + rd('l3')));
TL.WH = 0.3;
TL.c1 = TL.whip1 + TL.WH;                         // capsule macro (lands from the whip)
TL.c2 = cut('c2', TL.c1 + 0.6);                   // band macro (hard cut)
TL.c3 = cut('c3', TL.c2 + 0.6);                   // exploded wide (hard cut)
LS.L6 = +(TL.whip1 + 0.3).toFixed(3);
TL.l4In = TL.c3 + 0.15;
TL.whip2 = cut('whip2', Math.max(LE('L6') + 0.3, TL.l4In + rd('l4')));
TL.close = +(TL.whip2 - 0.5).toFixed(3);         // layers snap shut (the one impact), then whip
// ---------- S6 whip to the front, punch through the screen into the battery UI ----------
TL.WH2 = 0.3;
TL.punch = TL.whip2 + TL.WH2 + 0.1;              // dolly through the glass
TL.PU = 0.6;
TL.inside = TL.punch + TL.PU;
LS.L7 = +(TL.whip2 + 0.35).toFixed(3);
TL.l5In = TL.inside - 0.05;
// ---------- S7 pull-out from macro to the hero ----------
TL.mahIn = +(W('L7', 3) - 0.05).toFixed(3);       // 'mAh' rises on "milliamp"
TL.supIn = +(W('L7', 4) - 0.05).toFixed(3);       // 'supposedly' rises on "hours," (ahead of the word)
TL.pullOut = cut('pullOut', Math.max(LE('L7') + 0.02, TL.l5In + rd('l5'), TL.supIn + read(X.l5s)));
TL.PO = 1.5;
LS.L8 = +(TL.pullOut + 0.1).toFixed(3);
// ---------- S8 end card ----------
TL.endIn = cut('endIn', Math.max(LE('L8') - 1.35, TL.pullOut + TL.PO + 0.6));
LS.L9 = +(Math.max(LE('L8') + 0.15, TL.endIn + 0.3)).toFixed(3);
TL.ctaIn = +(LS.L9 - 0.05).toFixed(3);
TL.loop = TL.endIn + 0.2;                        // light runs the full edge loop (sonic logo)
TL.discIn = TL.pullOut + TL.PO - 0.1;             // disclaimer lands with the hero and carries into the end card
TL.total = +Math.max(LE('L9') + 1.15, TL.discIn + rd('e3'), TL.ctaIn + rd('e2'), TL.endIn + rd('e1')).toFixed(2);

// ---------- voice + captions ----------
const ORDER = Object.keys(VO);
TL.vo = ORDER.map(k => ({ id: k, start: LS[k], duration: VO[k].d, text: VO[k].text, src: VO[k].src,
  words: VO[k].w.map(([w, s, e]) => ({ w, start: s, end: e })) }));
const capW = k => VO[k].w.map(([w], i) => [w, W(k, i)]);
TL.caps = [];
ORDER.forEach((k, i) => {
  if (k === 'L9') return;                          // the CTA is on the end card itself
  const nx = ORDER[i + 1];
  const s = LS[k] - 0.08, e = Math.min(nx ? LS[nx] - 0.1 : TL.total, Math.max(LE(k) + 0.35, s + read(VO[k].text) * 0.8));
  TL.caps.push({ id: k, s: +s.toFixed(3), e: +e.toFixed(3), w: capW(k) });
});
TL.LS = LS; TL.LE = Object.fromEntries(ORDER.map(k => [k, LE(k)]));
root.TL = TL;
if (typeof module !== 'undefined') module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
