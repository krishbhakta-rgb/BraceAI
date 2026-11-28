// Single source of truth for timing (read by the page AND by scripts/mix.py via node).
// Voiceover-led: lines are placed with natural breaths (GAP = silence before each line);
// every visual cue below is derived from the placed VO word times.
// VO word times are copied from assets/audio/vo/timing.json (relative to each file's start);
// scripts/mix.py asserts they still match that file.
(function(root){
const VO = {
  L1: {d:2.485, text:"You're sharing your screen and Mom just texted.", w:[["You're",.06,.18],['sharing',.18,.44],['your',.44,.62],['screen',.62,.9],['and',.9,1.28],['Mom',1.28,1.56],['just',1.56,1.9],['texted.',1.9,2.4]]},
  L2: {d:1.241, text:'Everyone saw that.', w:[['Everyone',.06,.46],['saw',.46,.88],['that.',.88,1.12]]},
  L3: {d:4.341, text:'Messy desktop. Forty-seven tabs. Every. Single. Call.', w:[['Messy',.06,.44],['desktop.',.44,.78],['Forty-seven',1.22,1.82],['tabs.',1.82,2.3],['Every.',2.74,3.14],['Single.',3.28,3.7],['Call.',4.02,4.14]]},
  L4: {d:1.718, text:'Introducing Share Shield.', w:[['Introducing',.06,.74],['Share',.74,1.16],['Shield.',1.16,1.48]]},
  L5: {d:1.468, text:'One click when you share.', w:[['One',.06,.32],['click',.32,.6],['when',.6,.9],['you',.9,1.02],['share.',1.02,1.26]]},
  L6: {d:1.656, text:'Notifications? Held.', w:[['Notifications?',.06,.68],['Held.',1.1,1.46]]},
  L7: {d:1.798, text:'Your desktop? Tidied.', w:[['Your',.06,.2],['desktop?',.2,.7],['Tidied.',1.16,1.68]]},
  L8: {d:1.69,  text:'Private tabs? Blurred.', w:[['Private',.06,.32],['tabs?',.32,.84],['Blurred.',1.14,1.62]]},
  L9: {d:2.174, text:'Call over, and it all comes back.', w:[['Call',.06,.28],['over,',.28,.62],['and',.82,.9],['it',.9,1.04],['all',1.04,1.32],['comes',1.32,1.6],['back.',1.6,1.96]]},
  L10:{d:2.084, text:'Share your work. Not your life.', w:[['Share',.06,.3],['your',.3,.5],['work.',.5,.88],['Not',1.12,1.36],['your',1.36,1.62],['life.',1.62,1.88]]},
  L11:{d:1.684, text:'Share Shield. Would you turn it on?', w:[['Share',.06,.26],['Shield.',.26,.48],['Would',.78,.96],['you',.96,1.1],['turn',1.1,1.28],['it',1.28,1.38],['on?',1.38,1.52]]},
};
// silence before each line (s): 0.3-0.6 inside a scene, >= 1.0 before a scene change, never > 1.2
const GAP = {L1:.25, L2:.30, L3:.45, L4:1.05, L5:1.20, L6:1.20, L7:.45, L8:.45, L9:1.20, L10:1.10, L11:.50};
const ORDER = Object.keys(VO);
const LS = {}; let t = 0;
for (const k of ORDER) { t += GAP[k]; LS[k] = +t.toFixed(3); t += VO[k].d; }
const LE = k => LS[k] + VO[k].d;
const W = (k, i) => +(LS[k] + VO[k].w[Math.min(i, VO[k].w.length - 1)][1]).toFixed(3);

const TL = { TR: 0.8, PFD: 1.25, FLYD: 0.5, SWD: 0.6 };
TL.total = +(LE('L11') + 2.0).toFixed(3);              // 1.5 s still hold + 0.5 s fade after the last word
TL.FL = [null, LS.L4 - .8, LE('L4') + .15, LS.L6 - 1.0, LS.L10 - .8];
// ---- S1 hook + pain ----
TL.barIn = 0.0; TL.pull0 = 1.0; TL.pull1 = 2.6;
TL.hookText = W('L2', 0);
TL.hookW = [0, 1, 2].map(i => W('L2', i));
TL.pf1 = LS.L3 - .35;                                   // fly to the icons on "Messy desktop"
TL.pf2 = W('L3', 2) - .3;                               // fly to the tabs on "Forty-seven tabs"
TL.b2 = TL.pf2 + .85; TL.b3 = TL.pf2 + 1.25;
TL.every = [4, 5, 6].map(i => W('L3', i));
TL.everyOut = TL.FL[1] - .05;
// ---- S2 intro ----
TL.intro = W('L4', 0) - .05; TL.title = W('L4', 1) - .2; TL.tag = LE('L4') - .1;
// ---- S3 turn on ----
TL.curMove = TL.FL[2] + TL.TR; TL.oneClick = W('L5', 0); TL.ocW = [W('L5', 0), W('L5', 1)];
TL.click = W('L5', 1); TL.sheet = TL.click + .2; TL.tog = [0, 1, 2].map(k => TL.sheet + .4 + .25 * k);
TL.shareGo = TL.tog[2] + .25;
// ---- S4 magic (each beat lands on its spoken payoff word) ----
TL.beatA = LS.L6; TL.beatB = LS.L7; TL.beatC = LS.L8;
TL.held = W('L6', 1); TL.fly = [TL.held - .74, TL.held - .62, TL.held - .5];   // last banner lands on "Held."
TL.tidied = W('L7', 2); TL.sweep = TL.tidied - 1.0;                              // stacks form on "Tidied."
TL.blurred = W('L8', 2); TL.blur = TL.blurred - .15;                            // blur on "Blurred."
TL.magicEnd = LE('L8') + .3;
// ---- S4 after ----
TL.callEnd = LE('L8') + .45; TL.pop = TL.callEnd + .25; TL.curTo = TL.pop + .3;
TL.restore = W('L9', 2) - .05;
TL.back = [W('L9', 5) - .1, W('L9', 5) + .2, W('L9', 5) + .5]; TL.scatter = TL.back[0] + .2;
TL.after = [W('L9', 0), W('L9', 2)];
TL.af1W = [0, 1].map(i => W('L9', i)); TL.af2W = [2, 3, 4, 5, 6].map(i => W('L9', i));
TL.afterOut = TL.FL[4] + .05;
// ---- S5 end ----
TL.share = W('L10', 0); TL.notLife = W('L10', 3);
TL.e1W = [0, 1, 2].map(i => W('L10', i)); TL.e2W = [3, 4, 5].map(i => W('L10', i));
TL.endcard = W('L11', 0) - .1; TL.cta = W('L11', 2) - .05;
// ---- voiceover (absolute) + karaoke captions for lines without big type ----
TL.vo = ORDER.map(k => ({id: k, start: LS[k], duration: VO[k].d, text: VO[k].text,
  words: VO[k].w.map(([w, s, e]) => ({w, start: s, end: e}))}));
const capW = (k, a, b, keyIdx = []) => VO[k].w.slice(a, b).map(([w], j) => [w, W(k, a + j), keyIdx.includes(a + j) ? 1 : 0]);
TL.caps = [
  {s: LS.L1 - .12, e: LE('L1') + .3, w: capW('L1', 0, 8, [5])},
  {s: LS.L3 - .12, e: W('L3', 4) - .25, w: capW('L3', 0, 4, [3])},
  {s: W('L5', 2) - .12, e: TL.FL[3] - .05, w: capW('L5', 2, 5)},
  {s: LS.L6 - .12, e: LS.L7 - .12, w: capW('L6', 0, 2, [1])},
  {s: LS.L7 - .12, e: LS.L8 - .12, w: capW('L7', 0, 3, [2])},
  {s: LS.L8 - .12, e: TL.callEnd, w: capW('L8', 0, 3, [2])},
];
TL.lines = TL.vo.map(L => ({start: L.start, end: +(L.start + L.duration).toFixed(3), text: L.text}));
TL.LS = LS;
root.TL = TL;
if (typeof module !== 'undefined') module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
