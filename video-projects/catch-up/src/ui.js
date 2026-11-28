// Recreated iOS (dark mode) Messages UI, drawn in points onto a canvas (S px per pt).
// Generic iPhone layout (393x852 pt), no Apple logo. Group "Lake House 🏡", you = Rafi.
export const PT_W = 393, PT_H = 852;
const FONT = `Inter, 'Noto Color Emoji', sans-serif`;
const C = {bg: '#000000', inc: '#262629', out: '#0A84FF', grey: '#8E8E93', sep: 'rgba(84,84,88,.6)', nav: 'rgba(24,24,26,.94)',
  lime: '#C8F55A', lilac: '#B7A4FF', plum: '#1A0F2E', card: '#1C1C1E', chip: '#2C2C2E'};
export const COLORS = C;
const AV = {Teo: '#E0915A', Priya: '#C86B9E', Dev: '#5E9C8F', Junie: '#D6B04C', Marcus: '#6C7FD8', Ola: '#9A7AD6'};

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function font(ctx, size, weight = 400) { ctx.font = `${weight} ${size}px ${FONT}`; }

function statusBar(ctx) {
  ctx.fillStyle = '#fff'; font(ctx, 17, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('9:41', 64, 31);
  // dynamic island
  ctx.fillStyle = '#000'; rr(ctx, 133.5, 11, 126, 37, 18.5); ctx.fill();
  // signal
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) { rr(ctx, 300 + i * 5.2, 35 - (4 + i * 2.6), 3.4, 4 + i * 2.6, 1); ctx.fill(); }
  // wifi
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(331, 37, 3 + i * 3.6, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(331, 36.2, 1.3, 0, 7); ctx.fill();
  // battery
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; rr(ctx, 347, 25.5, 25, 12, 3.6); ctx.stroke();
  ctx.fillStyle = '#fff'; rr(ctx, 349, 27.5, 18.5, 8, 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, 373.2, 29.3, 1.6, 4.4, .8); ctx.fill();
}

function navBar(ctx) {
  ctx.fillStyle = C.nav; ctx.fillRect(0, 0, PT_W, 150);
  ctx.fillStyle = C.sep; ctx.fillRect(0, 150, PT_W, .5);
  statusBar(ctx);
  // back chevron + unread count pill
  ctx.strokeStyle = C.out; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(27, 76); ctx.lineTo(18, 86); ctx.lineTo(27, 96); ctx.stroke();
  ctx.fillStyle = C.out; rr(ctx, 33, 75, 30, 22, 11); ctx.fill();
  ctx.fillStyle = '#fff'; font(ctx, 14, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('12', 48, 86.5);
  // group avatar: 3 overlapping monograms in a 56pt circle
  ctx.save(); ctx.beginPath(); ctx.arc(196.5, 88, 28, 0, 7); ctx.clip();
  ctx.fillStyle = '#3A3A3C'; ctx.fillRect(160, 58, 80, 60);
  const mini = [['T', AV.Teo, 183, 79, 15], ['P', AV.Priya, 210, 82, 14], ['D', AV.Dev, 195, 103, 13]];
  for (const [l, c, x, y, r] of mini) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; font(ctx, r * .95, 600); ctx.fillText(l, x, y + .5); }
  ctx.restore();
  ctx.fillStyle = '#fff'; font(ctx, 12, 500); ctx.fillText('Lake House 🏡  ›', 196.5, 132);
  // facetime icon
  ctx.fillStyle = C.out; rr(ctx, 343, 79, 22, 15, 4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(366, 86.5); ctx.lineTo(375, 80.5); ctx.lineTo(375, 92.5); ctx.closePath(); ctx.fill();
}

function composer(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,.92)'; ctx.fillRect(0, 768, PT_W, 84);
  ctx.fillStyle = '#2C2C2E'; ctx.beginPath(); ctx.arc(34, 798, 17, 0, 7); ctx.fill();
  ctx.strokeStyle = '#AEAEB2'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34, 790); ctx.lineTo(34, 806); ctx.moveTo(26, 798); ctx.lineTo(42, 798); ctx.stroke();
  ctx.strokeStyle = '#3A3A3C'; ctx.lineWidth = 1; rr(ctx, 60, 780.5, 317, 36, 18); ctx.stroke();
  ctx.fillStyle = '#5A5A5F'; font(ctx, 17); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('iMessage', 74, 799);
  // mic
  ctx.strokeStyle = '#5A5A5F'; ctx.lineWidth = 1.8; rr(ctx, 353, 788, 7, 12, 3.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(356.5, 798, 6.5, 0, Math.PI); ctx.moveTo(356.5, 804.5); ctx.lineTo(356.5, 808); ctx.stroke();
  ctx.fillStyle = '#fff'; rr(ctx, 129.5, 838, 134, 5, 2.5); ctx.fill();
}

// bubble path with iOS-style tail
function bubblePath(ctx, x, y, w, h, out, tail) {
  const r = Math.min(18, h / 2);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (tail) {
    if (!out) { ctx.moveTo(x + 4, y + h - 14); ctx.quadraticCurveTo(x + 2, y + h - 2, x - 5, y + h); ctx.quadraticCurveTo(x + 6, y + h + 1, x + 12, y + h - 4); ctx.lineTo(x + 8, y + h - 14); }
    else { const X = x + w; ctx.moveTo(X - 4, y + h - 14); ctx.quadraticCurveTo(X - 2, y + h - 2, X + 5, y + h); ctx.quadraticCurveTo(X - 6, y + h + 1, X - 12, y + h - 4); ctx.lineTo(X - 8, y + h - 14); }
  }
}

function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

// draws text with **bold** segments
function richText(ctx, s, x, y, weight = 400) {
  const parts = s.split('**'); let cx = x;
  parts.forEach((p, i) => { font(ctx, 17, i % 2 ? 700 : weight); ctx.fillText(p, cx, y); cx += ctx.measureText(p).width; });
}

// messages: {from, text, out, time?}; drawn bottom-up from yBottom. Returns map of message y positions.
function messages(ctx, list, yBottom, hl) {
  const pos = {}; let y = yBottom;
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (m.time) { y -= 0; }
    font(ctx, 17); const lines = wrap(ctx, m.text.replace(/\*\*/g, ''), 250);
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
    const h = 14 + 22 * lines.length, w = tw + 26;
    const next = list[i + 1]; const tail = !next || next.from !== m.from || next.time;
    const prev = list[i - 1]; const showName = !m.out && (!prev || prev.from !== m.from || m.time);
    y -= h; const x = m.out ? 377 - w : 52;
    ctx.save();
    if (m.id && hl && hl.id === m.id && hl.p > 0) {           // jump-to highlight: lime ring + glow
      ctx.shadowColor = `rgba(200,245,90,${.75 * hl.p})`; ctx.shadowBlur = 22 * hl.p;
      ctx.strokeStyle = `rgba(200,245,90,${hl.p})`; ctx.lineWidth = 3; bubblePath(ctx, x - 3, y - 3, w + 6, h + 6, false, false); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = m.out ? C.out : C.inc; bubblePath(ctx, x, y, w, h, m.out, tail); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (lines.length === 1) richText(ctx, m.text, x + 13, y + h / 2 + .5);
    else lines.forEach((l, k) => { font(ctx, 17); ctx.fillText(l, x + 13, y + 7 + 11 + 22 * k); });
    if (m.tapback) {                                         // your 👍 tapback, top-right corner (blue = you)
      const bx = x + w - 6, by = y - 4;
      ctx.fillStyle = C.out; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx - 13, by + 13, 4, 0, 7); ctx.fill();
      font(ctx, 15); ctx.textAlign = 'center'; ctx.fillText('👍', bx, by + 1);
    }
    if (!m.out && tail) {                                    // avatar on the last bubble of a run
      ctx.fillStyle = AV[m.from] || '#777'; ctx.beginPath(); ctx.arc(30, y + h - 14, 14, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; font(ctx, 13, 600); ctx.textAlign = 'center'; ctx.fillText(m.from[0], 30, y + h - 13.5);
    }
    pos[m.id || i] = {x, y, w, h};
    y -= (tail ? 8 : 2);
    if (showName) { ctx.fillStyle = C.grey; font(ctx, 11.5); ctx.textAlign = 'left'; ctx.fillText(m.from, 64, y - 6); y -= 16; }
    if (m.time) { const [d, r] = m.time.split('|'); ctx.textBaseline = 'middle'; font(ctx, 11.5, 700); const w1 = ctx.measureText(d + ' ').width;
      font(ctx, 11.5, 400); const w2 = ctx.measureText(r).width; const x0 = 196.5 - (w1 + w2) / 2;
      ctx.fillStyle = C.grey; ctx.textAlign = 'left'; font(ctx, 11.5, 700); ctx.fillText(d + ' ', x0, y - 10); font(ctx, 11.5, 400); ctx.fillText(r, x0 + w1, y - 10); y -= 26; }
  }
  pos.top = y;
  return pos;
}

export const CHAT_TAIL = [
  {from: 'Junie', text: 'ok so who has the key'},
  {from: 'Ola', text: 'me. obviously'},
  {from: 'Marcus', text: "I call the room with the lake view"},
  {from: 'Priya', text: 'absolutely not 😂'},
  {from: 'Dev', text: 'Rafi?? you alive'},
  {from: 'Teo', text: 'he muted us again'},
];
export const JUMP_CHAT = [
  {from: 'Ola', text: "wait who's on kayaks", time: 'Fri|6:38 PM'},
  {from: 'Priya', text: "Rafi said he's bringing the kayaks 🛶", id: 'priya', tapback: true},
  {from: 'Junie', text: 'legend'},
  {from: 'Marcus', text: 'kayak king 👑'},
  {from: 'Teo', text: 'two kayaks or four'},
  {from: 'Dev', text: 'four. obviously'},
];

// summary card rows (shared by the in-UI card and the 3D glass slabs)
export const ROWS = [
  {icon: 'check', color: C.lime, label: 'Decided', body: 'Saturday, 10 am. Dev drives.'},
  {icon: 'open', color: C.lilac, label: 'Still open', body: "Who's bringing the kayaks?"},
  {icon: 'at', color: C.lime, label: 'You were mentioned 2×', chips: ['Teo · 2:14 PM', 'Priya · 6:40 PM']},
];
export const ROW_W = 361, ROW_H = 84;               // pt, one slab
export const CARD = {x: 16, y: 166, head: 46, gap: 10};
export const rowTop = k => CARD.y + CARD.head + k * (ROW_H + CARD.gap);

export function drawRow(ctx, k, {bg = true, hlChip = 0, chipTap = 0} = {}) {
  const R = ROWS[k];
  if (bg) { ctx.fillStyle = '#1F1E22'; rr(ctx, 0, 0, ROW_W, ROW_H, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; rr(ctx, .5, .5, ROW_W - 1, ROW_H - 1, 17.5); ctx.stroke(); }
  // icon
  const ix = 30, iy = 30;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (R.icon === 'check') { ctx.fillStyle = R.color; ctx.beginPath(); ctx.arc(ix, iy, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = C.plum; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(ix - 6, iy); ctx.lineTo(ix - 1.5, iy + 4.5); ctx.lineTo(ix + 6.5, iy - 4.5); ctx.stroke(); }
  if (R.icon === 'open') { ctx.strokeStyle = R.color; ctx.lineWidth = 2.6; ctx.setLineDash([4.2, 3.2]); ctx.beginPath(); ctx.arc(ix, iy, 11.5, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = R.color; ctx.beginPath(); ctx.arc(ix, iy, 3.5, 0, 7); ctx.fill(); }
  if (R.icon === 'at') { ctx.fillStyle = R.color; ctx.beginPath(); ctx.arc(ix, iy, 13, 0, 7); ctx.fill();
    ctx.fillStyle = C.plum; font(ctx, 17, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('@', ix, iy + .5); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = R.color; font(ctx, 15.5, 600); ctx.fillText(R.label, 54, 28);
  if (R.body) { ctx.fillStyle = '#fff'; font(ctx, 17.5, 500); ctx.fillText(R.body, 54, 57); }
  if (R.chips) {
    let x = 54;
    R.chips.forEach((c, j) => {
      font(ctx, 16, 600); const w = ctx.measureText(c).width + 32;
      const hl = j === 1 ? Math.max(hlChip, chipTap) : hlChip * .6;
      ctx.fillStyle = j === 1 && chipTap > 0 ? `rgba(200,245,90,${.22 + .5 * chipTap})` : C.chip; rr(ctx, x, 45, w, 28, 14); ctx.fill();
      if (hl > 0) { ctx.strokeStyle = `rgba(200,245,90,${hl})`; ctx.lineWidth = 1.6; rr(ctx, x + .8, 45.8, w - 1.6, 26.4, 13.2); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.fillText(c, x + 12, 59.5);
      ctx.fillStyle = C.grey; font(ctx, 16, 600); ctx.fillText('›', x + w - 16, 59);
      x += w + 8;
    });
  }
}
export function chipRect(j) {   // in row pt coords
  const tmp = document.createElement('canvas').getContext('2d'); let x = 54;
  for (let i = 0; i <= j; i++) { font(tmp, 16, 600); const w = tmp.measureText(ROWS[2].chips[i]).width + 32; if (i === j) return {x, y: 45, w, h: 28}; x += w + 8; }
}

// state: {mode:'chat'|'card'|'jump', pulse, card (0..1 unfold), lifted (0..1 rows ghosted), tap:{x,y,p}, hl}
export function drawUI(ctx, S, st) {
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, PT_W, PT_H);
  if (st.mode === 'jump') {
    const p = messages(ctx, JUMP_CHAT, 640, st.hl);
    messages(ctx, [{from: 'Marcus', text: 'carpool spreadsheet incoming'}, {from: 'Junie', text: 'please no spreadsheet'}], p.top - 4, null);
  } else {
    const dim = st.mode === 'card' ? .35 * Math.min(1, st.card * 1.5) : 0;
    const p = messages(ctx, CHAT_TAIL, 706, null);
    messages(ctx, [{from: 'Ola', text: 'bring sunscreen'}, {from: 'Teo', text: 'and bug spray 🦟'}], p.top - 4, null);
    if (dim) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 150, PT_W, 620); }
  }
  if (st.mode === 'card') drawCard(ctx, st);
  navBar(ctx);
  composer(ctx);
  if (st.mode === 'chat') drawPill(ctx, st);
  if (st.tap && st.tap.p > 0 && st.tap.p < 1) {               // iOS-style touch feedback
    const p = st.tap.p; ctx.fillStyle = `rgba(255,255,255,${.35 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(st.tap.x, st.tap.y, 12 + 34 * p, 0, 7); ctx.fill();
  }
}

export const PILL = {cx: 196.5, cy: 738, w: 222, h: 44};
function drawPill(ctx, st) {
  const {cx, cy, w, h} = PILL; const g = .5 + .5 * Math.sin(st.pulse || 0);
  ctx.save(); ctx.shadowColor = `rgba(200,245,90,${.35 + .3 * g})`; ctx.shadowBlur = 16 + 10 * g;
  ctx.fillStyle = C.lime; rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = C.plum; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  // sparkle glyph
  const sx = cx - w / 2 + 24, sy = cy;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 2.4 : 8; ctx.lineTo(sx + r * Math.cos(a - Math.PI / 2), sy + r * Math.sin(a - Math.PI / 2)); } ctx.closePath(); ctx.fill();
  font(ctx, 17, 700); ctx.fillText('Catch up', sx + 16, cy + .5);
  font(ctx, 15, 600); ctx.fillStyle = 'rgba(26,15,46,.62)'; ctx.fillText('· 247 new', sx + 16 + ctx.measureText('Catch up').width + 36, cy + .5);
}

function drawCard(ctx, st) {
  const p = Math.min(1, st.card); if (p <= 0) return;
  const e = 1 - Math.pow(1 - p, 3);
  const full = CARD.head + 3 * ROW_H + 2 * CARD.gap + 14;
  const h = 44 + (full - 44) * e, w = 222 + (ROW_W - 222) * e;
  const x = 196.5 - w / 2, y = CARD.y + (PILL.cy - 22 - CARD.y) * (1 - e);
  ctx.save(); ctx.globalAlpha = Math.min(1, p * 3);
  ctx.fillStyle = '#141316'; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(200,245,90,.45)'; ctx.lineWidth = 1.2; rr(ctx, x + .6, y + .6, w - 1.2, h - 1.2, 21.4); ctx.stroke();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // header
  ctx.globalAlpha = Math.max(0, (e - .5) * 2);
  ctx.fillStyle = C.lime; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const sx = CARD.x + 24, sy = CARD.y + 24;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 2.2 : 7.2; ctx.lineTo(sx + r * Math.cos(a - Math.PI / 2), sy + r * Math.sin(a - Math.PI / 2)); } ctx.closePath(); ctx.fill();
  font(ctx, 16, 700); ctx.fillText('Catch up', sx + 14, sy + .5);
  ctx.fillStyle = C.grey; font(ctx, 13, 500); ctx.textAlign = 'right'; ctx.fillText('247 messages · since 1:05 PM', CARD.x + ROW_W - 16, sy + .5);
  // rows (ghosted while lifted out as 3D slabs)
  for (let k = 0; k < 3; k++) {
    const ry = rowTop(k); const a = Math.max(0, (e - .6) / .4 - k * .15);
    ctx.save(); ctx.translate(CARD.x, ry);
    const lifted = st.lifted || 0;
    ctx.globalAlpha = Math.min(1, a) * (1 - .82 * lifted);
    drawRow(ctx, k, {bg: true});
    ctx.restore();
  }
  ctx.restore();
}

export function measureJump(ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); return messages(ctx, JUMP_CHAT, 640, null); }
