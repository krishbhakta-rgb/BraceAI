// Single source of truth for timing (read by the page AND by scripts/mix.py via node).
// Reading-pace budget: ~0.17 s + 0.045 s/char per word, +0.55 s after . ? !
(function(root){
const TL = {
  total: 33.4,
  TR: 0.8,                       // scene-to-scene flight length
  // flights between scene roots: s1 desk -> s2 intro -> s3 huddle -> s4 desk (magic/after) -> s5 end
  FL: [null, 8.4, 11.4, 15.6, 27.0],
  // ---- S1 hook ----
  hookText: 0.9,                 // "Everyone saw that."
  pull0: 1.6, pull1: 3.0,        // camera pull-back reveals the call
  barIn: 0.0,                    // Huddle's floating share bar slides in
  // ---- S1 pain (in-scene flights, PFD long) ----
  pf1: 3.0, pf2: 4.25, PFD: 1.25,
  b2: 4.62, b3: 5.02,            // "Group chat" + "Your order has shipped" banners
  every: [5.3, 5.95, 6.6],       // "Every. Single. Call."
  everyOut: 8.38,
  // ---- S2 intro ----
  intro: 8.45, title: 8.6, tag: 9.1,
  // ---- S3 turn on ----
  curMove: 12.2, click: 12.95, oneClick: 13.0, sheet: 13.15, tog: [13.55, 13.8, 14.05], shareGo: 14.35,
  // ---- S4 magic (camera locked) ----
  beatA: 16.55, beatB: 18.75, beatC: 20.95, magicEnd: 23.15,
  fly: [16.6, 16.72, 16.84], FLYD: 0.5, // banners -> "3 held" chip (lands at fly+FLYD)
  sweep: 18.95, SWD: 0.6,        // icons -> stacks (stagger <= 0.6)
  blur: 21.15,                   // private tabs blur (stagger 0.12)
  // ---- S4 after ----
  callEnd: 23.25, pop: 23.5, curTo: 23.9, restore: 24.55, back: [24.75, 25.15, 25.5], scatter: 24.95,
  after: [23.75, 24.75],         // "Call over." / "It all comes back."
  afterOut: 27.12,
  // ---- S5 end ----
  share: 27.2, notLife: 28.55, endcard: 30.45, cta: 30.95,
};
TL.lines = [
  {start: 0.0,  end: TL.hookText, text: 'Mom: Good luck at the big interview sweetie!! ❤️ Wear the nice shirt'},
  {start: TL.hookText, end: 3.1, text: 'Everyone saw that.'},
  {start: TL.every[0], end: TL.everyOut, text: 'Every. Single. Call.'},
  {start: TL.intro, end: TL.FL[2], text: 'INTRODUCING · Share Shield · A DESKTOP CONCEPT'},
  {start: TL.oneClick, end: TL.FL[3], text: 'One click. · Share Shield is on'},
  {start: TL.beatA, end: TL.beatB, text: 'Notifications: held.'},
  {start: TL.beatB, end: TL.beatC, text: 'Desktop: tidied.'},
  {start: TL.beatC, end: TL.magicEnd, text: 'Private tabs: blurred.'},
  {start: TL.after[0], end: TL.afterOut, text: 'Call over. It all comes back.'},
  {start: TL.share, end: TL.endcard, text: 'Share your work. Not your life.'},
  {start: TL.endcard, end: TL.total, text: 'Share Shield · Would you turn it on?'},
];
root.TL = TL;
if (typeof module !== 'undefined') module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
