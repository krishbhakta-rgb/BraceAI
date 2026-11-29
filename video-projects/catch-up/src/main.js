// Catch Up — deterministic Three.js film. window.renderFrame(t,{sub,shutter}) renders frame t synchronously.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {drawUI, drawRow, chipRect, PT_W, PT_H, ROWS, ROW_W, ROW_H, rowTop, PILL, JUMP_CHAT} from './ui.js';

const TL = window.TL, D = TL.D;
const W = 1920, H = 1080, FPS = 30;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const P = (t, a, b) => clamp((t - a) / (b - a));
const smooth = u => u * u * (3 - 2 * u);
const E = {
  out3: u => 1 - Math.pow(1 - u, 3), out5: u => 1 - Math.pow(1 - u, 5), in2: u => u * u, in3: u => u * u * u,
  inOut: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  inertia: u => .35 * u + .65 * smooth(u),                       // already moving at u=0
  whip: u => 1 - Math.pow(1 - u, 3.4),                            // 70 % of travel in the first 30 % of time
  back: (u, c = 1.0) => 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2),   // overshoot ~4-6 %
  ramp2: (u, k = .72) => u + k * Math.sin(4 * Math.PI * u) / (4 * Math.PI),           // fast-slow-fast-slow-fast
  rampIn: u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2,
};
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = true;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const PR = renderer.getPixelRatio(), RW = Math.round(W * PR), RH = Math.round(H * PR);
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, W / H, .5, 4000);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .42;
scene.fog = new THREE.Fog(0x1c1030, 260, 1500);

// ---------------------------------------------------------------- studio: dome, floor, lights
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {},
  vertexShader: `varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vd;
    vec3 s2l(vec3 c){ return pow(c, vec3(2.2)); }
    void main(){ float y = vd.y;
      vec3 low = s2l(vec3(.071,.039,.133)), hor = s2l(vec3(.110,.063,.188)), top = s2l(vec3(.165,.090,.278));
      vec3 c = y < 0. ? mix(hor, low, clamp(-y*4.,0.,1.)) : mix(hor, top, smoothstep(0.,.55,y));
      float g = pow(max(0., dot(vd, normalize(vec3(-.35,.25,-1.)))), 6.);   // lilac haze behind the tower
      c += s2l(vec3(.72,.64,1.))*g*.10;
      gl_FragColor = vec4(c,1.); }`,
}));
scene.add(dome);

const floorMat = new THREE.MeshPhysicalMaterial({color: 0x2a1846, roughness: .38, metalness: 0, clearcoat: .55, clearcoatRoughness: .3});
const floor = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), floorMat);
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

scene.add(new THREE.HemisphereLight(0x4a3780, 0x120a22, .55));
const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
key.position.set(70, 150, 105); key.target.position.set(0, 30, -5); scene.add(key, key.target);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, {left: -75, right: 75, top: 95, bottom: -75, near: 40, far: 420}); key.shadow.radius = 4;
const rim = new THREE.SpotLight(0xb7a4ff, 9000, 0, .55, 1, 2); rim.position.set(-90, 120, -140); rim.target.position.set(0, 40, -5); scene.add(rim, rim.target);
const kick = new THREE.PointLight(0xc8f55a, 900, 140, 2); kick.position.set(48, 8, 26); scene.add(kick);
const front = new THREE.PointLight(0xf6f1e7, 500, 200, 2); front.position.set(-30, 35, 80); scene.add(front);
const camFill = new THREE.DirectionalLight(0xe9e1ff, 1.5); scene.add(camFill, camFill.target);   // follows the camera (soft key from upper-left of lens)

// ---------------------------------------------------------------- phone
const PH = {w: 7.15, h: 14.67, r: 1.12, depth: .62, bev: .1};
function rrShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
function normUV(geo, ranges) {   // remap cap UVs to the shape bbox (0..1) for the given vertex ranges
  geo.computeBoundingBox(); const b = geo.boundingBox, pos = geo.attributes.position, uv = geo.attributes.uv;
  for (const [s, n] of ranges) for (let i = s; i < s + n; i++) uv.setXY(i, (pos.getX(i) - b.min.x) / (b.max.x - b.min.x), (pos.getY(i) - b.min.y) / (b.max.y - b.min.y));
  uv.needsUpdate = true;
}
const phoneRoot = new THREE.Group(); scene.add(phoneRoot);        // base pose (bob applied here)
const phone = new THREE.Group(); phoneRoot.add(phone);
phoneRoot.position.set(0, 11.2, 0); phone.rotation.x = -.105;
{
  const g = new THREE.ExtrudeGeometry(rrShape(PH.w - 2 * PH.bev, PH.h - 2 * PH.bev, PH.r - PH.bev),
    {depth: PH.depth, bevelEnabled: true, bevelThickness: PH.bev, bevelSize: PH.bev, bevelSegments: 5, curveSegments: 24});
  g.translate(0, 0, -PH.depth / 2);
  const glassBlack = new THREE.MeshPhysicalMaterial({color: 0x050506, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05});
  const titanium = new THREE.MeshPhysicalMaterial({color: 0x9a96a3, roughness: .3, metalness: 1, clearcoat: .4, clearcoatRoughness: .2});
  const body = new THREE.Mesh(g, [glassBlack, titanium]); body.castShadow = true; body.receiveShadow = true; phone.add(body);
  // side buttons
  const btnG = new THREE.BoxGeometry(.18, 1, .32);
  for (const [x, y, h] of [[-PH.w / 2 - .05, 3.9, .75], [-PH.w / 2 - .05, 2.5, 1.35], [-PH.w / 2 - .05, .85, 1.35], [PH.w / 2 + .05, 2.3, 2.0]]) {
    const b = new THREE.Mesh(btnG, titanium); b.scale.y = h; b.position.set(x, y, 0); b.castShadow = true; phone.add(b);
  }
}
const SCR = {w: 6.62, h: 6.62 * PT_H / PT_W, z: PH.depth / 2 + PH.bev + .004};
const K_PT = SCR.w / PT_W;
const ptToLocal = (px, py, z = SCR.z) => V3(-SCR.w / 2 + px * K_PT, SCR.h / 2 - py * K_PT, z);
const UI_S = 6;                                                    // 6 px per pt -> 2358 x 5112 (sharp at 4K)
const uiCanvas = document.createElement('canvas'); uiCanvas.width = PT_W * UI_S; uiCanvas.height = PT_H * UI_S;
const uiCtx = uiCanvas.getContext('2d');
const uiTex = new THREE.CanvasTexture(uiCanvas); uiTex.colorSpace = THREE.SRGBColorSpace; uiTex.anisotropy = ANISO;
uiTex.minFilter = THREE.LinearMipmapLinearFilter; uiTex.generateMipmaps = true;
{
  const g = new THREE.ShapeGeometry(rrShape(SCR.w, SCR.h, 1.0), 24); normUV(g, [[0, g.attributes.position.count]]);
  const m = new THREE.MeshBasicMaterial({map: uiTex, color: 0xf0f0f0}); m.toneMapped = true;
  const screen = new THREE.Mesh(g, m); screen.position.z = SCR.z; phone.add(screen);
  // glass reflection layer (additive specular only)
  const gl2 = new THREE.MeshPhysicalMaterial({color: 0x000000, roughness: .16, metalness: 0, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, envMapIntensity: .14, specularIntensity: .7});
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(PH.w - .12, PH.h - .12, PH.r - .05), 24), gl2); glass.position.z = SCR.z + .02; phone.add(glass);
}

// ---------------------------------------------------------------- bubble atlas + tower
const SNIPS = [
  'ok Saturday or Sunday??', 'Saturday!!', 'Sunday works better', 'who has the key', 'Ola has the key', 'wait which lake house',
  'the one with the dock', 'I can drive Friday', 'why not 😭', 'the speed bump incident', 'lmaooo', '😂😂😂', 'I\'m bringing snacks 🍿',
  'no more pretzels', 'pretzels are a personality', 'is there wifi', 'who cares about wifi', 'I care about wifi', '10 am??', '10 is a crime',
  'fine 10:30', 'Junie\'s doing food 🙌', 'I\'ll make the playlist', 'no Marcus playlists', 'rude', 'do we need sleeping bags',
  'there are beds Teo', '4 beds 6 people', 'I call the lake view', 'absolutely not', 'rock paper scissors', 'send the address', '📍 pinned',
  'Rafi??', 'he muted us again', 'classic Rafi', 'carpool spreadsheet', 'please no spreadsheet', 'too late', 'the grill works right?',
  'it worked in 2019', 'bring sunscreen', 'and bug spray', 'ok', 'lol', '👍', 'wait what', 'omg yes',
  // index 48+ : special
  'Dev is NOT driving', 'Saturday 10. final?', 'ok who\'s on kayaks', '@Rafi you\'re on kayaks?', 'omw', 'count me in',
];
const SP = {stop0: 48, stop1: 49, stop2: 50, mention: 51, out0: 52, out1: 53};
const B = {h: 2.7, ppcm: 90, maxW: 16, depth: .55, bev: .16};
const CELL_W = Math.round(B.maxW * B.ppcm), CELL_H = Math.round(B.h * B.ppcm), COLS = 2, ROWS_A = Math.ceil(SNIPS.length / COLS);
const atlas = document.createElement('canvas'); atlas.width = CELL_W * COLS; atlas.height = CELL_H * ROWS_A;
const actx = atlas.getContext('2d');
const BFONT = Math.round(B.h * .4 * B.ppcm), PAD = B.h * .46;
const snipKind = i => i === SP.mention ? 'mention' : (i === SP.out0 || i === SP.out1 || i === 7 || i === 30) ? 'out' : 'inc';
const KIND = {inc: {bg: '#ECE8F4', fg: '#1D1A26', side: 0xe2dcef}, out: {bg: '#0A84FF', fg: '#FFFFFF', side: 0x0a7af0}, mention: {bg: '#C8F55A', fg: '#1A0F2E', side: 0xc0ee50}};
const snipW = [];
function buildAtlas() {
  for (let i = 0; i < SNIPS.length; i++) {
    const k = KIND[snipKind(i)];
    actx.font = `${i === SP.mention ? 600 : 500} ${BFONT}px Inter, 'Noto Color Emoji'`;
    const tw = actx.measureText(SNIPS[i]).width / B.ppcm;
    const w = Math.min(B.maxW - .4, Math.max(B.h * 1.15, tw + 2 * PAD)); snipW.push(w);
    const cx = (i % COLS) * CELL_W, cy = Math.floor(i / COLS) * CELL_H;
    actx.fillStyle = k.bg; actx.fillRect(cx, cy, CELL_W, CELL_H);
    actx.fillStyle = k.fg; actx.textBaseline = 'middle'; actx.textAlign = 'center';
    actx.fillText(SNIPS[i], cx + (w / 2 + .35) * B.ppcm, cy + CELL_H * .52);   // +tail margin (see bubbleGeo)
  }
}
const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.colorSpace = THREE.SRGBColorSpace; atlasTex.anisotropy = ANISO;
function bubbleGeo(i) {
  const w = snipW[i], h = B.h, r = h / 2, out = snipKind(i) === 'out', T = .35;   // T = tail extent left of x=0
  const s = new THREE.Shape(); const X = x => out ? w - x : x;
  s.moveTo(X(r * .95), 0); s.lineTo(X(w - r), 0);
  const ax = (cx, cy, a0, a1) => { for (let k = 0; k <= 10; k++) { const a = a0 + (a1 - a0) * k / 10; s.lineTo(X(cx + r * Math.cos(a)), cy + r * Math.sin(a)); } };
  ax(w - r, r, -Math.PI / 2, Math.PI / 2); s.lineTo(X(r), h); ax(r, r, Math.PI / 2, Math.PI * .86);
  s.quadraticCurveTo(X(.12), r * .35, X(-T), -.02); s.quadraticCurveTo(X(r * .45), .1, X(r * .95), 0);
  const g = new THREE.ExtrudeGeometry(s, {depth: B.depth, bevelEnabled: true, bevelThickness: B.bev, bevelSize: B.bev * .8, bevelSegments: 3, curveSegments: 6});
  // cap UVs -> atlas cell (cell spans x = -T .. maxW-T, y = 0 .. h)
  const pos = g.attributes.position, uv = g.attributes.uv, cap = g.groups[0];
  const col = i % COLS, row = Math.floor(i / COLS);
  for (let v = cap.start; v < cap.start + cap.count; v++) {
    let x = pos.getX(v); if (out) x = w - x;              // outgoing: mirrored shape, text still reads left-to-right
    let lu = (x + T) / B.maxW, lv = pos.getY(v) / h;
    if (pos.getZ(v) < B.depth / 2) { lu = (B.maxW - .15) / B.maxW; lv = .5; }   // back cap: plain bubble colour (no mirrored text)
    uv.setXY(v, (col + clamp(lu)) / COLS, 1 - (row + 1) / ROWS_A + clamp(lv) / ROWS_A);
  }
  g.translate(-w / 2, -h / 2, -B.depth / 2);
  return g;
}
const tower = new THREE.Group(); scene.add(tower);
const far = new THREE.Group(); scene.add(far); const farB = [];
const AX = V3(0, 0, -5);                                          // tower axis
const bubbles = [];                                               // {mesh, base:{pos, rot}, a, y, r, s}
let stopBubbles = [];
function buildTower() {
  const geos = SNIPS.map((_, i) => bubbleGeo(i));
  const faceM = {}, sideM = {};
  for (const k of Object.keys(KIND)) {
    faceM[k] = new THREE.MeshPhysicalMaterial({map: atlasTex, roughness: .34, clearcoat: 1, clearcoatRoughness: .14,
      sheen: k === 'inc' ? .5 : 0, sheenColor: new THREE.Color(0xb7a4ff), sheenRoughness: .5});
    sideM[k] = new THREE.MeshPhysicalMaterial({color: KIND[k].side, roughness: .3, clearcoat: 1, clearcoatRoughness: .12});
    if (k === 'mention') { faceM[k].emissive = new THREE.Color(0xc8f55a); faceM[k].emissiveMap = atlasTex; faceM[k].emissiveIntensity = .45; sideM[k].emissive = new THREE.Color(0xc8f55a); sideM[k].emissiveIntensity = .5; }
  }
  const R = rng(4242);
  const NH = 214, rise = 4.3 / (2 * Math.PI);
  let a = 0, y = 22, prevW = 6;
  const pool = []; for (let i = 0; i < 48; i++) if (snipKind(i) !== 'out') pool.push(i);
  for (let n = 0; n < 247; n++) {
    let si = pool[Math.floor(R() * pool.length)];
    if (n % 23 === 7) si = 7; if (n % 31 === 13) si = SP.out0 + (n % 2);
    const helix = n < NH;
    let pos, rad, s, ang;
    if (helix) {
      s = .5 + .5 * smooth(clamp((y - 22) / 26));
      rad = 4.6 + 12.2 * smooth(clamp((y - 22) / 24)) + (R() - .5) * 1.6;
      const da = ((prevW / 2 + snipW[si] / 2) * s + .9) / rad; a += da; y += da * rise * (.6 + .4 * s);
      prevW = snipW[si]; ang = a;
      pos = V3(AX.x + rad * Math.cos(a), y + (R() - .5) * .8, AX.z + rad * Math.sin(a));
    } else {                                                        // strays orbiting outside the helix
      ang = R() * Math.PI * 2; rad = 27 + R() * 9; s = .9 + R() * .2;
      const yy = 34 + R() * 70; pos = V3(AX.x + rad * Math.cos(ang), yy, AX.z + rad * Math.sin(ang));
    }
    const m = new THREE.Mesh(geos[si], [faceM[snipKind(si)], sideM[snipKind(si)]]);
    m.castShadow = true; m.receiveShadow = true;
    const rot = new THREE.Euler(((R() - .5) * .12), Math.PI / 2 - ang + (R() - .5) * .3, (R() - .5) * .14, 'YXZ');
    m.position.copy(pos); m.rotation.copy(rot); m.scale.setScalar(s);
    tower.add(m);
    bubbles.push({mesh: m, si, pos: pos.clone(), rot: rot.clone(), a: ang, rad, s, helix, geos});
  }
  // far background bubbles: never collapse, drift slowly -> bokeh depth + ambient motion in every shot
  const R2 = rng(77);
  const farMat = new THREE.MeshPhysicalMaterial({color: 0x6b5a99, roughness: .35, clearcoat: 1, clearcoatRoughness: .2});
  for (let n = 0; n < 34; n++) {
    const si = pool[Math.floor(R2() * pool.length)], ang = R2() * Math.PI * 2, rad = 230 + R2() * 300, yy = 10 + R2() * 220;
    const m = new THREE.Mesh(geos[si], farMat);
    m.scale.setScalar(1.6 + R2() * 1.6); m.rotation.set((R2() - .5) * .5, Math.PI / 2 - ang + (R2() - .5) * .8, (R2() - .5) * .4);
    far.add(m); farB.push({m, ang, rad, yy, sp: .012 + R2() * .02, ph: R2() * 6});
  }
  // burst stops: re-skin 4 helix bubbles at chosen heights/angles (camera spirals down through them)
  const want = [[64, 0], [58.5, -.75], [53.5, -1.45], [47.5, -2.25]];
  const a0 = bubbles.filter(b => b.helix && Math.abs(b.pos.y - 64) < 2.2)[0].a;
  const used = new Set();
  stopBubbles = want.map(([yy, da], k) => {
    let best = null, bs = 1e9;
    for (const b of bubbles) { if (!b.helix || used.has(b)) continue;
      const dA = Math.atan2(Math.sin(b.a - (a0 + da)), Math.cos(b.a - (a0 + da)));
      const sc = Math.pow((b.pos.y - yy) / 1.5, 2) + Math.pow(dA * 16 / 4, 2); if (sc < bs) { bs = sc; best = b; } }
    used.add(best);
    const si = [SP.stop0, SP.stop1, SP.stop2, SP.mention][k];
    best.si = si; best.mesh.geometry = geos[si]; best.mesh.material = [faceM[snipKind(si)], sideM[snipKind(si)]];
    best.s = 1; best.mesh.scale.setScalar(1); best.rad += 3.2; best.pos.set(AX.x + best.rad * Math.cos(best.a), best.pos.y, AX.z + best.rad * Math.sin(best.a)); best.mesh.position.copy(best.pos); best.rot.set(0, Math.PI / 2 - best.a, 0, 'YXZ'); best.mesh.rotation.copy(best.rot);
    // nudge neighbours away so the stop bubble reads clean
    for (const o of bubbles) { if (o === best || used.has(o)) continue; const dy = o.pos.y - best.pos.y;
      const dA = Math.atan2(Math.sin(o.a - best.a), Math.cos(o.a - best.a)) * best.rad;
      if (Math.abs(dy) < 4.2 && Math.abs(dA) < snipW[si] * .5 + 9) { o.rad = Math.max(3, o.rad - 5); o.s *= .8;
        o.pos.set(AX.x + o.rad * Math.cos(o.a), o.pos.y + (dy > 0 ? 1.2 : -1.2), AX.z + o.rad * Math.sin(o.a)); o.mesh.position.copy(o.pos); o.mesh.scale.setScalar(o.s); } }
    return best;
  });
}

// ---------------------------------------------------------------- summary slabs (3D glass rows)
const SLAB_S = 7;                                                 // px per pt for slab faces
const slabs = [];
function slabTex(k, opts) {
  const c = document.createElement('canvas'); c.width = ROW_W * SLAB_S; c.height = ROW_H * SLAB_S;
  const x = c.getContext('2d'); x.setTransform(SLAB_S, 0, 0, SLAB_S, 0, 0); drawRow(x, k, opts);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return {c, x, t};
}
function buildSlabs() {
  const w = ROW_W * K_PT, h = ROW_H * K_PT;
  for (let k = 0; k < 3; k++) {
    const g = new THREE.ExtrudeGeometry(rrShape(w - .08, h - .08, 18 * K_PT), {depth: .16, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 3, curveSegments: 12});
    normUV(g, [[g.groups[0].start, g.groups[0].count]]); g.translate(0, 0, -.08);
    const tx = slabTex(k, {});
    const face = new THREE.MeshPhysicalMaterial({map: tx.t, roughness: .25, clearcoat: 1, clearcoatRoughness: .08, emissive: 0xffffff, emissiveMap: tx.t, emissiveIntensity: .55, transparent: true});
    const edgeCol = k === 1 ? 0xb7a4ff : 0xc8f55a;
    const side = new THREE.MeshPhysicalMaterial({color: edgeCol, roughness: .2, metalness: .1, emissive: edgeCol, emissiveIntensity: .25, transparent: true, clearcoat: 1});
    const m = new THREE.Mesh(g, [face, side]); m.castShadow = true; m.visible = false;
    phone.add(m);
    slabs.push({mesh: m, tx, face, side, home: ptToLocal(ROW_W / 2 + 16, rowTop(k) + ROW_H / 2, SCR.z + .1), key: ''});
  }
}

// ---------------------------------------------------------------- post: DOF (half res) + accumulation + output
const rtScene = new THREE.WebGLRenderTarget(RW, RH, {type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(RW, RH)});
rtScene.depthTexture.type = THREE.FloatType;
const half = (o = {}) => new THREE.WebGLRenderTarget(RW >> 1, RH >> 1, {type: THREE.HalfFloatType, ...o});
const rtCoc = half(), rtBlur = half();
const rtDof = new THREE.WebGLRenderTarget(RW, RH, {type: THREE.HalfFloatType});
const rtAcc = new THREE.WebGLRenderTarget(RW, RH, {type: THREE.HalfFloatType});
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene();
const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsScene.add(fsQuad);
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const cocCommon = `
  uniform sampler2D tDepth; uniform float uNear, uFar, uFocus, uAper, uMaxR;
  float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uNear*uFar)/((uFar-uNear)*d - uFar); }
  float coc(vec2 uv){ float z = -viewZ(uv); return clamp(uAper * (1. - uFocus/z) * 22., -uMaxR, uMaxR); }   // px (full res), signed (near < 0)
`;
const matCoc = new THREE.ShaderMaterial({uniforms: {tColor: {value: null}, tDepth: {value: null}, uNear: {value: .5}, uFar: {value: 4000}, uFocus: {value: 30}, uAper: {value: 1}, uMaxR: {value: 26 * PR}},
  vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D tColor; ${cocCommon}
  void main(){ gl_FragColor = vec4(texture2D(tColor, vUv).rgb, coc(vUv)); }`, depthTest: false, depthWrite: false});
const matBlur = new THREE.ShaderMaterial({uniforms: {tCoc: {value: null}, uTexel: {value: new THREE.Vector2(2 / RW, 2 / RH)}, uMaxR: {value: 26 * PR}},
  vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D tCoc; uniform vec2 uTexel; uniform float uMaxR;
  void main(){ vec4 c0 = texture2D(tCoc, vUv); float r0 = abs(c0.a)*.5; vec3 acc = c0.rgb; float tot = 1.;
    if (uMaxR > .5) {
    for (int i = 1; i < 44; i++) { float fi = float(i); float rr = sqrt(fi/44.) * uMaxR*.5; float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a)) * rr; vec4 s = texture2D(tCoc, vUv + o*uTexel); float rs = abs(s.a)*.5;
      float m = s.a < 0. ? smoothstep(rr-1., rr+1., rs) : smoothstep(rr-1., rr+1., min(rs, max(r0, 0.) + 1.5) );   // near bleeds, far does not over sharp
      m = max(m, smoothstep(rr-1., rr+1., min(rs, r0)));
      acc += s.rgb*m; tot += m; } }
    // carry max near coc for the composite
    gl_FragColor = vec4(acc/tot, c0.a); }`, depthTest: false, depthWrite: false});
const matComp = new THREE.ShaderMaterial({uniforms: {tColor: {value: null}, tBlur: {value: null}, tDepth: {value: null}, uNear: {value: .5}, uFar: {value: 4000}, uFocus: {value: 30}, uAper: {value: 1}, uMaxR: {value: 26 * PR}, uTexel: {value: new THREE.Vector2(2 / RW, 2 / RH)}},
  vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D tColor, tBlur; uniform vec2 uTexel; ${cocCommon}
  void main(){ vec3 sharp = texture2D(tColor, vUv).rgb; vec4 bl = texture2D(tBlur, vUv); float c = abs(coc(vUv));
    float nearC = 0.; for (int i = 0; i < 6; i++){ float a = float(i)*1.0472; nearC = max(nearC, -texture2D(tBlur, vUv + vec2(cos(a),sin(a))*uTexel*2.).a); }
    float k = smoothstep(.8, 2.6, max(c, nearC*.9));
    gl_FragColor = vec4(mix(sharp, bl.rgb, k), 1.); }`, depthTest: false, depthWrite: false});
const matAcc = new THREE.ShaderMaterial({uniforms: {tSrc: {value: null}, uW: {value: 1}}, vertexShader: VS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform float uW; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb*uW, 1.); }`,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true});
const matOut = new THREE.ShaderMaterial({uniforms: {tSrc: {value: null}, uVig: {value: .32}, uLift: {value: 0}}, vertexShader: VS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc; uniform float uVig, uLift;
  void main(){ vec3 c = texture2D(tSrc, vUv).rgb; vec2 q = vUv - .5; q.x *= 1.25; float v = 1. - uVig*smoothstep(.2, .85, length(q));
    gl_FragColor = vec4(c*v + uLift, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`, depthTest: false, depthWrite: false});
function pass(mat, target) { fsQuad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }

// ---------------------------------------------------------------- camera rig
// pose = {p: Vector3, q: target Vector3, fov, roll, aper}
const pose = (p, q, fov = 36, aper = .8, roll = 0) => ({p, q, fov, aper, roll});
const phoneStatic = new THREE.Matrix4();
function phoneLocal(v) { return v.clone().applyMatrix4(phoneStatic); }
function cyl(p) { const d = p.clone().sub(AX); return {r: Math.hypot(d.x, d.z), a: Math.atan2(d.z, d.x), y: p.y}; }
function fromCyl(c) { return V3(AX.x + c.r * Math.cos(c.a), c.y, AX.z + c.r * Math.sin(c.a)); }
function lerpAngle(a, b, u) { return a + (b - a) * u; }
function mixCyl(A, B, u, turns = 0) {    // interpolate position & target in cylindrical coords around the tower axis
  const ca = cyl(A.p), cb = cyl(B.p); let db = cb.a - ca.a; db = Math.atan2(Math.sin(db), Math.cos(db)) + turns * 2 * Math.PI;
  const ta = cyl(A.q), tb = cyl(B.q); let dt = tb.a - ta.a; dt = Math.atan2(Math.sin(dt), Math.cos(dt)) + turns * 2 * Math.PI;
  return pose(fromCyl({r: lerp(ca.r, cb.r, u), a: ca.a + db * u, y: lerp(ca.y, cb.y, u)}),
    fromCyl({r: lerp(ta.r, tb.r, u), a: ta.a + dt * u, y: lerp(ta.y, tb.y, u)}), lerp(A.fov, B.fov, u), lerp(A.aper, B.aper, u), lerp(A.roll, B.roll, u));
}
function mixLog(A, B, u, uDist = u) {     // target lerp, view direction slerp, distance in log space (crash zooms)
  const q = A.q.clone().lerp(B.q, clamp(u));
  const da = A.p.clone().sub(A.q), db = B.p.clone().sub(B.q);
  const la = da.length(), lb = db.length();
  const qa = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), da.clone().normalize());
  const qb = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), db.clone().normalize());
  const dir = V3(0, 0, 1).applyQuaternion(qa.slerp(qb, clamp(u)));
  const dist = Math.exp(lerp(Math.log(la), Math.log(lb), uDist));
  return pose(q.clone().add(dir.multiplyScalar(dist)), q, lerp(A.fov, B.fov, clamp(u)), lerp(A.aper, B.aper, clamp(u)), lerp(A.roll, B.roll, clamp(u)));
}
function orbit(Pz, ang, pitch = 0, center = Pz.q) {     // rotate pose position around its target (yaw about world up)
  const d = Pz.p.clone().sub(center); d.applyAxisAngle(V3(0, 1, 0), ang);
  const right = V3(0, 1, 0).cross(d).normalize(); d.applyAxisAngle(right, pitch);
  return pose(center.clone().add(d), Pz.q.clone(), Pz.fov, Pz.aper, Pz.roll);
}
function dolly(Pz, k) { return pose(Pz.q.clone().add(Pz.p.clone().sub(Pz.q).multiplyScalar(k)), Pz.q.clone(), Pz.fov, Pz.aper, Pz.roll); }

let K = {};                                                      // key poses, built after the world exists
function buildPoses() {
  phoneStatic.copy(phone.matrixWorld);
  const stopPose = (b, d, fov = 32, aper = 1.2) => {
    const n = V3(Math.cos(b.a), 0, Math.sin(b.a));
    return pose(b.pos.clone().add(n.multiplyScalar(d)).add(V3(0, 1.1, 0)), b.pos.clone().add(V3(0, .1, 0)), fov, aper);
  };
  K.S = stopBubbles.map((b, i) => { const fov = i === 3 ? 30 : 32; const fw = 2 * Math.tan(fov * Math.PI / 360) * W / H;
    return stopPose(b, Math.max(14, snipW[b.si] * (i === 3 ? 1.45 : 1.75) / fw), fov, i === 3 ? 1.35 : 1.15); });
  const s0 = cyl(K.S[0].p);
  K.A0 = pose(V3(20, 6, 38), V3(-24, 22, -5), 48, .7);
  K.A1 = orbit(dolly(K.A0, .84), .22); K.A1.p.y -= 4.5; K.A1.q.y -= 4.5;
  // clear the line of sight to each burst bubble
  for (const [i, Sp] of K.S.entries()) { const b = stopBubbles[i], seg = new THREE.Line3(Sp.p, b.pos), cp = V3();
    for (const o of bubbles) { if (stopBubbles.includes(o)) continue; seg.closestPointToPoint(o.pos, true, cp);
      const u = cp.distanceTo(Sp.p) / Sp.p.distanceTo(b.pos);
      if (u > .05 && u < .97 && cp.distanceTo(o.pos) < snipW[o.si] * o.s * .5 + snipW[b.si] * .22 + 1.5) {
        o.rad = Math.max(3, o.rad - 7); o.s *= .7; o.pos.set(AX.x + o.rad * Math.cos(o.a), o.pos.y, AX.z + o.rad * Math.sin(o.a)); o.mesh.position.copy(o.pos); o.mesh.scale.setScalar(o.s); } } }
  K.D0 = pose(fromCyl({r: 54, a: s0.a + 2.2, y: 128}), fromCyl({r: 0, a: s0.a + 2.2, y: 112}), 40, .9);   // top of tower
  // phone front (perpendicular to the screen) — in phone-local terms
  const scrN = V3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(phoneStatic)).normalize();
  const scrC = phoneLocal(V3(0, 0, SCR.z));
  const scrC2 = phoneLocal(V3(0, -1.15, SCR.z));
  K.P0 = pose(scrC2.clone().add(scrN.clone().multiplyScalar(45)), scrC2.clone(), 26, .5);
  K.P1 = dolly(K.P0, .955);
  const pillW = phoneLocal(ptToLocal(PILL.cx, PILL.cy - 40));
  K.PT = pose(pillW.clone().add(scrN.clone().multiplyScalar(14.5)), pillW, 26, .45);
  // exploded view: stack centre in front of the screen
  const stackC = phoneLocal(V3(0, .05, 4.6));
  K.X0 = pose(stackC.clone().add(scrN.clone().multiplyScalar(16.6)).add(V3(0, .5, 0)), stackC, 30, .3);
  K.X1 = orbit(K.X0, .36, 0);
  // climax: Priya's bubble (jump state) framed left, type column on the right
  const pb = UIPOS.priya; const xL = -SCR.w / 2 + 12 * K_PT - .25;
  const Wf = (PH.w / 2 - xL) / .53, d = Wf / (2 * Math.tan(15 * Math.PI / 180) * W / H);
  const qC = phoneLocal(V3(xL + Wf / 2, SCR.h / 2 - (pb.y + pb.h / 2 - 6) * K_PT, SCR.z));
  K.C0 = pose(qC.clone().add(scrN.clone().multiplyScalar(d)), qC, 30, .45);
  K.C1 = orbit(dolly(K.C0, .82), -.13);
  // end: phone on the right third, type on the left
  K.E0 = pose(V3(-6, 19, 66), V3(-15.5, 12.5, 0), 30, .4);
  K.E1 = orbit(dolly(K.E0, .8), .3, -.06, V3(0, 11, 0));
}

function camAt(t) {
  const T = TL;
  const whip1 = T.whipUp + D.whipUp, co1 = T.crashOut + D.crashOut, ci1 = T.crashIn + D.crashIn, ec1 = T.endCrash + D.endCrash;
  const phC = phoneRoot.position;
  if (t < T.whipUp) { const Pz = mixLog(K.A0, K.A1, E.inertia(P(t, 0, T.whipUp))); Pz.fd = Pz.p.distanceTo(phC); return Pz; }
  if (t < whip1) { const u = E.whip(P(t, T.whipUp, whip1)); const Pz = mixCyl(K.A1, K.D0, u); Pz.fd = lerp(K.A1.p.distanceTo(phC), K.D0.p.distanceTo(K.D0.q), u); return Pz; }
  if (t < T.diveEnd) {                                                     // hero: helical dive, speed-ramped
    const u = E.ramp2(P(t, whip1, T.diveEnd));
    const Pz = mixCyl(K.D0, K.S[0], u, -1);
    Pz.aper = 1.0 + .25 * Math.sin(Math.PI * u); return Pz;
  }
  const st = [...T.stops, T.mention];
  for (let k = 0; k < 3; k++) {                                            // whip-brakes between burst stops
    const a = st[k], b = st[k + 1], w0 = b - D.whip;
    if (t < w0 && t >= a) return dolly(K.S[k], 1 - .04 * E.out3(P(t, a, w0)));                    // brake drift
    if (t < b && t >= w0) { const src = dolly(K.S[k], .96); return mixCyl(src, K.S[k + 1], E.whip(P(t, w0, b))); }
  }
  if (t < T.crashOut) return dolly(K.S[3], 1 - .12 * E.out3(P(t, T.mention, T.crashOut)));         // slow-mo on the mention
  if (t < co1) { const u = P(t, T.crashOut, co1); return mixLog(dolly(K.S[3], .88), K.P0, E.whip(u), E.back(u, .9)); }   // crash out
  const pt0 = T.tap - .3, pb0 = T.collapse + .06, pb1 = T.collapse + .5;
  if (t < pt0) return mixLog(K.P0, K.PT, E.whip(P(t, co1 + .05, pt0)));                  // speed-ramped push onto the button
  if (t < pb0) return dolly(K.PT, 1 - .03 * P(t, pt0, pb0));                               // hold on the tap
  if (t < pb1) return mixLog(dolly(K.PT, .97), K.P0, E.inOut(P(t, pb0, pb1)));           // pull back as the tower drains in
  if (t < T.explode) return mixLog(K.P0, K.P1, E.inertia(P(t, pb1, T.explode)));
  const x0 = T.explode + .55;
  if (t < x0) return mixLog(K.P1, K.X0, E.inOut(P(t, T.explode, x0)));                         // lift into the exploded view
  if (t < T.crashIn) return orbit(K.X0, .36 * E.inOut(P(t, x0, T.crashIn + .4)), 0);   // slow orbit
  if (t < ci1) { const u = P(t, T.crashIn, ci1); const src = orbit(K.X0, .36 * E.inOut(P(T.crashIn, x0, T.crashIn + .4)), 0);
    return mixLog(src, K.C0, E.in2(u) * .3 + .7 * E.whip(u), E.back(u, .8)); }             // crash in through the chip
  if (t < T.endCrash) return mixLog(K.C0, K.C1, E.inertia(P(t, ci1, T.endCrash + .6)));       // slow-mo push
  if (t < ec1) { const u = P(t, T.endCrash, ec1); const src = mixLog(K.C0, K.C1, E.inertia(P(T.endCrash, ci1, T.endCrash + .6))); return mixLog(src, K.E0, E.whip(u), E.back(u, 1.1)); }
  { const Pz = mixLog(K.E0, K.E1, P(t, ec1, TL.total)); return dolly(Pz, 1 - .16 * E.inOut(P(t, T.cta - .1, T.cta + .75)) - .06 * E.inOut(P(t, T.cta + 1.9, T.cta + 2.6))); }
}

// ---------------------------------------------------------------- world state at t
const UIPOS = {};
let uiKey = '';
function uiState(t) {
  const T = TL;
  if (t < T.cardIn) {
    const tap = P(t, T.tap - .02, T.tap + .4);
    return {mode: 'chat', pulse: +(t * 3.2).toFixed(2), tap: {x: PILL.cx - 30, y: PILL.cy, p: +tap.toFixed(3)}};
  }
  if (t < T.jumpLand - .12 || t >= T.endCrash + D.endCrash * .5) {
    const lifted = t >= T.endCrash ? 0 : P(t, T.explode, T.explode + .3);
    return {mode: 'card', card: +P(t, T.cardIn, T.cardIn + .42).toFixed(3), lifted: +lifted.toFixed(3)};
  }
  const p = P(t, T.jumpLand, T.jumpLand + .35), hl = Math.max(0, Math.sin(Math.PI * clamp(p)) * .6 + .4 * clamp(p * 3));
  return {mode: 'jump', hl: {id: 'priya', p: +hl.toFixed(3)}};
}
function updateUI(t) {
  const st = uiState(t); const k = JSON.stringify(st);
  if (k === uiKey) return; uiKey = k;
  drawUI(uiCtx, UI_S, st); uiTex.needsUpdate = true;
}

const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
function updateWorld(t) {
  const T = TL;
  // phone float (ambient motion that keeps holds alive)
  phoneRoot.position.y = 11.2 + .12 * Math.sin(t * 1.3);
  phoneRoot.rotation.z = .006 * Math.sin(t * .9 + 1);
  { const e0 = T.endCrash + D.endCrash; phoneRoot.rotation.y = t > e0 ? -.5 * Math.sin(Math.PI * .5 * Math.min(1, (t - e0) / 2.6)) + .9 * Math.max(0, (t - e0 - 1.4)) / 3.4 * 0 - .5 * Math.sin(Math.PI * Math.max(0, t - e0) / 4.6) : 0; }
  phoneRoot.updateMatrixWorld(true);
  for (const f of farB) { const a = f.ang + f.sp * t; f.m.position.set(AX.x + f.rad * Math.cos(a), f.yy + 2 * Math.sin(t * .5 + f.ph), AX.z + f.rad * Math.sin(a)); }
  // tower: gentle bob; collapse streams every bubble into the screen
  const scr = phone.localToWorld(V3(0, -.5, SCR.z + .5));
  const showTower = t < T.collapse + D.collapse + .05;
  tower.visible = showTower;
  if (showTower) {
    const c0 = T.collapse;
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i], m = b.mesh;
      const bob = .25 * Math.sin(t * 1.1 + i * .7);
      if (t < c0) {
        const sp = b.helix ? .11 * (Math.min(t, T.whipUp) - T.whipUp) : 0;           // tower spins, unwinding to rest at the whip
        if (sp) { const a = b.a + sp; m.position.set(AX.x + b.rad * Math.cos(a), b.pos.y + bob, AX.z + b.rad * Math.sin(a)); m.rotation.set(b.rot.x, b.rot.y - sp, b.rot.z, 'YXZ'); m.scale.setScalar(b.s); m.visible = true; continue; }
        m.position.set(b.pos.x, b.pos.y + bob, b.pos.z); m.rotation.copy(b.rot); m.scale.setScalar(b.s); m.visible = true; continue; }
      const order = clamp((b.pos.y - 22) / 90) * .7 + (b.helix ? 0 : .12);
      const u = P(t, c0 + order * .55, c0 + order * .55 + .38);
      if (u >= 1) { m.visible = false; continue; } m.visible = true;
      const e = E.in3(u);
      const ang = b.a + 2.2 * e;                                  // swirl as it drains
      const rr = b.rad * (1 - e);
      const pos = V3(AX.x + rr * Math.cos(ang), lerp(b.pos.y + bob, scr.y, E.in2(u)), AX.z + rr * Math.sin(ang));
      pos.lerp(scr, e); pos.z += Math.sin(Math.PI * u) * 9 * (1 - e);
      m.position.copy(pos); m.scale.setScalar(b.s * (1 - .9 * e)); m.rotation.copy(b.rot);
    }
  }
  // slabs
  const ex = T.explode;
  for (let k = 0; k < 3; k++) {
    const S = slabs[k], m = S.mesh;
    const lift = E.back(P(t, ex + .07 * k, ex + .07 * k + .55), .7);
    const out = P(t, T.crashIn + .02, T.crashIn + D.crashIn * .8);
    const endT = T.endCrash + D.endCrash * .6;
    if (t >= endT) {                                           // end card: the 3 lines float in a slowly turning stack
      const u = E.out3(P(t, endT, endT + .9)), sp = (t - endT) * .16;
      m.visible = true; S.face.opacity = S.side.opacity = 1; S.face.emissiveIntensity = .5; S.side.emissiveIntensity = .5;
      const ang = -.55 + sp + k * .0;
      m.position.set(lerp(0, -6.8, u) + Math.sin(ang) * (k - 1) * 1.6, 1.6 + (1 - k) * 2.6 * u + .45 * Math.sin(t * 2.6 + k * 1.3) * u, lerp(SCR.z, 4 + k * 1.8, u));
      m.scale.setScalar(lerp(.6, 1.15, u)); m.rotation.set(.12 * Math.sin(t * 1.9 + k), .45 - .38 * Math.sin(t * 1.5 + k * .9), .05 * Math.sin(t * 2.2 + k));
      const dk = E.inOut(P(t, T.cta + 1.9 + .08 * k, T.cta + 2.5 + .08 * k));            // the 3 lines dock back into the phone
      if (dk > 0) { m.position.lerp(S.home, dk); m.scale.setScalar(lerp(m.scale.x, 1, dk)); m.rotation.set(m.rotation.x * (1 - dk), m.rotation.y * (1 - dk), m.rotation.z * (1 - dk)); m.visible = dk < .999; }
      continue;
    }
    m.visible = t >= ex && out < 1;
    if (!m.visible) continue;
    const hlOn = [T.hl[0], T.hl[1], T.hl[2]].map((h, j) => P(t, h - .05, h + .25) * (j === 2 ? 1 : 1 - P(t, T.hl[j + 1] - .05, T.hl[j + 1] + .25)));
    const hl = hlOn[k];
    const sc = lerp(1, 1.45, lift);
    const tgt = V3(0, .45 + (1 - k) * 2.2, 2.0 + 2.6 * k + .5 * hl);
    const p = S.home.clone().lerp(tgt, lift);
    p.y += .05 * Math.sin(t * 1.7 + k * 2) * lift;                               // float
    p.x += (k - 1) * 18 * E.in2(out); p.z += 10 * E.in2(out); p.y += (1 - k) * 6 * E.in2(out);   // fly past camera on the crash-in
    m.position.copy(p); m.scale.setScalar(sc);
    m.rotation.set(-.02 * lift, 0, 0);
    S.face.opacity = S.side.opacity = 1 - out;
    S.face.emissiveIntensity = .42 + .18 * hl; S.side.emissiveIntensity = .2 + 1.4 * hl;
    // chip glow / tap feedback redraws the third slab
    if (k === 2) {
      const hc = +P(t, T.chipsHl - .05, T.chipsHl + .3).toFixed(2), tp = +P(t, T.chipTap - .02, T.chipTap + .15).toFixed(2);
      const key = hc + ',' + tp;
      if (key !== S.key) { S.key = key; S.tx.x.setTransform(1, 0, 0, 1, 0, 0); S.tx.x.clearRect(0, 0, S.tx.c.width, S.tx.c.height); S.tx.x.setTransform(SLAB_S, 0, 0, SLAB_S, 0, 0); drawRow(S.tx.x, 2, {hlChip: hc, chipTap: tp}); S.tx.t.needsUpdate = true; }
    }
  }
  updateUI(t);
}

// ---------------------------------------------------------------- DOM overlay
const $ = id => document.getElementById(id);
function words(el, html) { el.innerHTML = html; return [...el.querySelectorAll('.w')]; }
let capEls = [];
function buildOverlay() {
  const cap = $('cap');
  capEls = TL.caps.map(c => {
    const d = document.createElement('div'); d.className = 'pill';
    d.innerHTML = c.w.map(([w, , k]) => `<span class="cw${k ? ' k' : ''}">${w}</span>`).join(' ');
    cap.appendChild(d); return d;
  });
  // fit the kayak lines into the right column
  const ky = $('kayak'); let fs = 82; ky.style.fontSize = fs + 'px';
  while (ky.scrollWidth > 860 && fs > 56) { fs -= 2; ky.style.fontSize = fs + 'px'; }
}
function rise(el, t, t0, dy = 28, dur = .34) {
  const p = E.out3(P(t, t0 - .04, t0 - .04 + dur));
  el.style.opacity = p.toFixed(3); el.style.transform = `translate3d(0,${((1 - p) * dy).toFixed(1)}px,0)`;
}
function updateOverlay(t) {
  const T = TL;
  // hook
  const hk = $('hook'), ho = E.in2(P(t, T.hookOut - .12, T.hookOut + .14));
  hk.style.opacity = (1 - ho).toFixed(3); hk.style.transform = `translate3d(0,${(-140 * ho).toFixed(1)}px,0)`;
  hk.style.display = ho >= 1 ? 'none' : 'block';
  // captions (karaoke)
  T.caps.forEach((c, i) => {
    const el = capEls[i]; const a = E.out3(P(t, c.s, c.s + .22)), b = E.in2(P(t, c.e - .16, c.e));
    const on = t >= c.s && t < c.e; el.style.display = on ? 'inline-block' : 'none'; if (!on) return;
    el.style.opacity = (a * (1 - b)).toFixed(3); el.style.transform = `translate3d(0,${((1 - a) * 22 + b * 10).toFixed(1)}px,0)`;
    el.querySelectorAll('.cw').forEach((sp, j) => sp.classList.toggle('on', t >= c.w[j][1] - .03));
  });
  // climax type
  const ky = $('kayak'), kw = ky.querySelectorAll('.w');
  const kOut = P(t, T.endCrash - .1, T.endCrash + .12);
  ky.style.display = t >= T.kayakW[0] - .1 && kOut < 1 ? 'block' : 'none';
  ky.style.opacity = (1 - kOut).toFixed(3);
  kw.forEach((w, i) => rise(w, t, T.kayakW[Math.min(i, T.kayakW.length - 1)], 34, .32));
  // end card
  const en = $('end'); en.style.display = t >= T.endWord - .1 ? 'block' : 'none';
  rise($('endW'), t, T.endWord, 40, .45); rise($('endS'), t, T.endWord + .35, 24, .4); rise($('endC'), t, T.cta, 30, .4);
}

// ---------------------------------------------------------------- frame
function renderGL(t) {
  updateWorld(t);
  const c = camAt(t);
  camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.q);
  if (c.roll) camera.rotateZ(c.roll);
  camera.updateMatrixWorld();
  camFill.position.copy(V3(-.6, .8, .3).applyQuaternion(camera.quaternion).multiplyScalar(50).add(c.p)); camFill.target.position.copy(c.q);
  camera.fov = c.fov; camera.updateProjectionMatrix();
  const focus = c.fd || c.p.distanceTo(c.q);
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  for (const m of [matCoc, matComp]) { const u = m.uniforms; u.tDepth.value = rtScene.depthTexture; u.uFocus.value = focus; u.uAper.value = c.aper * PR; u.uNear.value = camera.near; u.uFar.value = camera.far; }
  matCoc.uniforms.tColor.value = rtScene.texture; pass(matCoc, rtCoc);
  matBlur.uniforms.tCoc.value = rtCoc.texture; pass(matBlur, rtBlur);
  matComp.uniforms.tColor.value = rtScene.texture; matComp.uniforms.tBlur.value = rtBlur.texture; pass(matComp, rtDof);
}
function renderFrame(t, opt = {}) {
  t = Math.round(t * FPS * 1000) / (FPS * 1000);
  const n = Math.max(1, opt.sub | 0), sh = opt.shutter ?? .5, fps = opt.fps || FPS;
  if (n === 1) { renderGL(t); matOut.uniforms.tSrc.value = rtDof.texture; }
  else {
    renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (let k = 0; k < n; k++) {
      renderGL(t + ((k + .5) / n - .5) * sh / fps);
      matAcc.uniforms.tSrc.value = rtDof.texture; matAcc.uniforms.uW.value = 1 / n;
      renderer.autoClear = false; pass(matAcc, rtAcc); renderer.autoClear = true;   // accumulate (no clear between sub-frames)
    }
    updateWorld(t); matOut.uniforms.tSrc.value = rtAcc.texture;
  }
  pass(matOut, null);
  updateOverlay(t);
  return true;
}
// screen-space motion (px per frame) of the camera, used by render.js to decide on sub-frame motion blur
function motionAt(t) {
  const a = camAt(t), b = camAt(t + 1 / FPS);
  const cam = c => { const k = new THREE.PerspectiveCamera(c.fov, W / H, .5, 4000); k.position.copy(c.p); k.lookAt(c.q); k.updateMatrixWorld(); return k; };
  const ca = cam(a), cb = cam(b); const f = a.p.distanceTo(a.q);
  let mx = 0;
  for (const [x, y] of [[0, 0], [-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) {
    const v = V3(x, y, .5).unproject(ca).sub(ca.position).normalize().multiplyScalar(f).add(ca.position);
    const pa = v.clone().project(ca), pb = v.clone().project(cb);
    mx = Math.max(mx, Math.hypot((pa.x - pb.x) * W / 2, (pa.y - pb.y) * H / 2));
  }
  const T = TL; if (t > T.collapse + .1 && t < T.collapse + D.collapse) mx = Math.max(mx, 30);
  return mx;
}

// ---------------------------------------------------------------- boot
(async () => {
  await document.fonts.ready;
  await Promise.all(['500 20px Inter', '600 20px Inter', '700 20px Inter', '600 20px Unbounded', '600 20px "Familjen Grotesk"', '20px "Noto Color Emoji"'].map(f => document.fonts.load(f, 'Aa😂🛶🏡')));
  buildAtlas(); atlasTex.needsUpdate = true;
  buildTower(); buildSlabs();
  // measure Priya's bubble in the jump state
  const tmp = document.createElement('canvas'); tmp.width = 4; tmp.height = 4;
  const pos = (() => { const c = document.createElement('canvas'); c.width = PT_W; c.height = PT_H; return c.getContext('2d'); })();
  Object.assign(UIPOS, (await import('./ui.js')).measureJump(pos));
  phoneRoot.updateMatrixWorld(true); buildPoses();
  buildOverlay();
  renderFrame(0);
  window.__ready = true;
})();
window.__dbg = {K, V3, pose, orbit, dolly, buildPoses}; window.renderFrame = renderFrame; window.getTotal = () => TL.total; window.motionAt = motionAt;
window.setTiming = () => {};
