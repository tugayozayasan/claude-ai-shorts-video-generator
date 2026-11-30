// blok.js — "Blok kafa" voxel look: blocky cast (blocky.js) in a voxel world (grass/dirt/stone/plank blocks, cube trees, square sun, flat clouds).
// blok.html?w=1080&h=1920            → 9 s demo (establish crane → walk-in → reaction → push-in), window.frame(t) → jpeg
// blok.html?lineup=1                  → whole cast lined up (review sheet);  &mood=happy to swap faces
// PAGE=blok.html node render.cjs out/blok.mp4 1080 1920 30      (stills: … 30 1 4 7)
import * as THREE from 'three';
import { makeStickRig } from './stickrig.js';
import { makePost } from './post.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 540), HH = +(Q.get('h') || 960);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const eio = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
{ const f = new FontFace('Anton', 'url(./film/Anton.ttf)'); await f.load(); document.fonts.add(f); }

// ---------- renderer / light ----------
const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8ec5ff'); scene.fog = new THREE.Fog('#b9dcff', 28, 70);
const camera = new THREE.PerspectiveCamera(40, WW / HH, 0.05, 400);
const hemi = new THREE.HemisphereLight('#dceeff', '#6f8f4a', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
const SUNDIR = V(-0.5, 0.78, 0.42).normalize();
const post = makePost({ renderer, scene, camera, W: WW, H: HH }); const U = post.grade.uniforms;
renderer.toneMappingExposure = 1.0; U.uSat.value = 1.18; U.uWarm.value = 0.03; U.uCon.value = 1.06; U.uVig.value = 0.86;
post.bloomPass.threshold = 0.92; post.bloomPass.strength = 0.35;

// ---------- pixel block textures (16×16, nearest) ----------
function pix(draw, w = 16, h = 16, seed = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); let s = seed * 7919 + 13; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  draw((x, y, col, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }, R, g);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
const sh = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const field = (base, amt) => (set, R) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, sh(base, 1 - amt + R() * amt * 2)); };
const T = {
  grassTop: pix(field('#6aa84f', 0.14), 16, 16, 1),
  grassSide: pix((set, R) => { field('#8a5a36', 0.16)(set, R); for (let x = 0; x < 16; x++) { const d = 3 + (R() * 3 | 0); for (let y = 0; y < d; y++) set(x, y, sh('#6aa84f', 0.86 + R() * 0.28)); } }, 16, 16, 2),
  dirt: pix(field('#8a5a36', 0.16), 16, 16, 3),
  stone: pix((set, R) => { field('#8d8d8d', 0.12)(set, R); for (let i = 0; i < 9; i++) set(R() * 15 | 0, R() * 15 | 0, '#6f6f6f', 2, 1); }, 16, 16, 4),
  plank: pix((set, R) => { field('#b88a52', 0.08)(set, R); for (let y = 3; y < 16; y += 4) set(0, y, '#7d5a32', 16, 1); for (let y = 0; y < 16; y += 4) set((y * 5) % 16, y, '#7d5a32', 1, 3); }, 16, 16, 5),
  log: pix((set, R) => { for (let x = 0; x < 16; x++) { const c = x % 4 === 0 ? '#4a3420' : '#6b4b2c'; for (let y = 0; y < 16; y++) set(x, y, sh(c, 0.9 + R() * 0.2)); } }, 16, 16, 6),
  logTop: pix((set, R) => { field('#b88a52', 0.06)(set, R); for (const r of [6, 3]) { for (let a = 0; a < 40; a++) set(8 + Math.round(Math.cos(a / 6.4) * r), 8 + Math.round(Math.sin(a / 6.4) * r), '#8a6438'); } set(0, 0, '#6b4b2c', 16, 1); set(0, 15, '#6b4b2c', 16, 1); set(0, 0, '#6b4b2c', 1, 16); set(15, 0, '#6b4b2c', 1, 16); }, 16, 16, 7),
  leaves: pix((set, R, g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (R() < 0.13) continue; set(x, y, sh('#3f8a2e', 0.75 + R() * 0.45)); } }, 16, 16, 8),
  cobble: pix((set, R) => { field('#7a7a7a', 0.1)(set, R); for (let i = 0; i < 16; i++) { const x = R() * 13 | 0, y = R() * 13 | 0; set(x, y, '#9a9a9a', 3, 2); set(x, y + 2, '#555', 3, 1); } }, 16, 16, 9),
  glass: pix((set) => { set(0, 0, '#dff3ff', 16, 1); set(0, 15, '#dff3ff', 16, 1); set(0, 0, '#dff3ff', 1, 16); set(15, 0, '#dff3ff', 1, 16); set(4, 4, '#ffffff', 2, 1); set(4, 5, '#ffffff', 1, 2); }, 16, 16, 10),
  water: pix(field('#3a78d6', 0.1), 16, 16, 11),
  sand: pix(field('#dccf96', 0.08), 16, 16, 12),
  flowerR: pix((set) => { set(7, 10, '#3a7a2a', 2, 6); set(6, 6, '#e0342c', 4, 4); set(7, 7, '#f6d04a', 2, 2); }, 16, 16, 13),
  flowerY: pix((set) => { set(7, 10, '#3a7a2a', 2, 6); set(6, 7, '#f6d04a', 4, 3); }, 16, 16, 14),
};
const M = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });
const MAT = { grass: [M(T.grassSide), M(T.grassSide), M(T.grassTop), M(T.dirt), M(T.grassSide), M(T.grassSide)], dirt: M(T.dirt), stone: M(T.stone), plank: M(T.plank), cobble: M(T.cobble), sand: M(T.sand),
  log: [M(T.log), M(T.log), M(T.logTop), M(T.logTop), M(T.log), M(T.log)], leaves: M(T.leaves, { alphaTest: 0.5, transparent: false }), glass: M(T.glass, { transparent: true, opacity: 0.55 }), water: M(T.water, { transparent: true, opacity: 0.8 }) };

// ---------- voxel world: blocks are 1 m, ground top at y = 0 ----------
const blocks = {}; const put = (k, x, y, z) => (blocks[k] ||= []).push([x, y, z]);
const hgt = (x, z) => { const d = Math.hypot(x, z + 8); return d > 30 ? 3 : d > 26 ? 2 : d > 22 ? 1 : (x > 11 && z < -6 && z > -20) ? 1 : 0; };
for (let x = -26; x <= 26; x++) for (let z = -44; z <= 12; z++) { const h = hgt(x, z), pond = (x - 6) ** 2 / 9 + (z + 2) ** 2 / 4 < 1;
  if (pond) { put('water', x, -1, z); put('sand', x, -2, z); continue; }
  const path = Math.abs(x - Math.round(Math.sin(z * 0.25) * 1.5)) < 1 && z > -14;
  put(path ? 'sand' : 'grass', x, h - 1, z); for (let y = h - 2; y >= h - 2 && y >= -2; y--) put('dirt', x, y, z); }
// house (planks + cobble base + glass + stepped roof), door gap toward +z
const HX = -6, HZ = -9;
for (let x = HX - 3; x <= HX + 3; x++) for (let z = HZ - 2; z <= HZ + 2; z++) for (let y = 0; y < 4; y++) { const edge = x === HX - 3 || x === HX + 3 || z === HZ - 2 || z === HZ + 2; if (!edge) continue;
  if (z === HZ + 2 && x === HX && y < 2) continue; const win = y === 1 && ((z === HZ + 2 && Math.abs(x - HX) === 2) || (Math.abs(x - HX) === 3 && z === HZ));
  put(win ? 'glass' : y === 0 ? 'cobble' : ((x === HX - 3 || x === HX + 3) && (z === HZ - 2 || z === HZ + 2)) ? 'log' : 'plank', x, y, z); }
for (let s = 0; s < 3; s++) for (let x = HX - 4 + s; x <= HX + 4 - s; x++) for (const z of [HZ - 3 + s, HZ + 3 - s]) put('plank', x, 4 + s, z);
for (let x = HX - 1; x <= HX + 1; x++) put('plank', x, 6, HZ);
// trees
const tree = (x, z, h = 5) => { const g = hgt(x, z); for (let y = 0; y < h; y++) put('log', x, g + y, z);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = h - 2; dy <= h + 1; dy++) { const r = dy > h - 1 ? 1 : 2; if (Math.abs(dx) > r || Math.abs(dz) > r || (dx === 0 && dz === 0 && dy < h)) continue; if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; put('leaves', x + dx, g + dy, z + dz); } };
[[3, -12], [10, -16, 6], [-14, -4], [-16, -18, 6], [14, 2], [-3, -24, 6], [8, -30], [18, -22, 6], [-20, 4]].forEach(a => tree(...a));
const flowers = []; for (let i = 0; i < 46; i++) { const x = ((i * 37) % 40) - 20, z = -((i * 53) % 34) + 6; if (Math.abs(x) < 2 || (x - 6) ** 2 / 9 + (z + 2) ** 2 / 4 < 1.4 || hgt(x, z)) continue; flowers.push([x, z, i % 2]); }
const geo = new THREE.BoxGeometry(1, 1, 1), dummy = new THREE.Object3D();
for (const k in blocks) { const L = blocks[k], im = new THREE.InstancedMesh(geo, MAT[k], L.length); L.forEach(([x, y, z], i) => { dummy.position.set(x, y + 0.5, z); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
  im.castShadow = k !== 'water' && k !== 'glass'; im.receiveShadow = true; scene.add(im); }
{ const fg = new THREE.PlaneGeometry(0.8, 0.8); for (const [x, z, c] of flowers) for (const a of [Math.PI / 4, -Math.PI / 4]) { const f = new THREE.Mesh(fg, M(c ? T.flowerY : T.flowerR, { alphaTest: 0.5, side: THREE.DoubleSide })); f.position.set(x, 0.4, z); f.rotation.y = a; scene.add(f); } }
// square sun + flat blocky clouds
const sunQ = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4c8').multiplyScalar(2.2), fog: false })); scene.add(sunQ);
const clouds = new THREE.Group(); { const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#d8e8ff', emissiveIntensity: 0.55, fog: false });
  for (let i = 0; i < 14; i++) { const g = new THREE.Group(); const n = 2 + (i % 3); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(4 + ((i * 7 + k * 3) % 5), 1.2, 3 + ((i + k) % 3)), cm); b.position.set(k * 3 - n, 0, ((k * 5) % 3) - 1); g.add(b); }
    g.position.set(((i * 23) % 90) - 45, 26 + (i % 3) * 2, -20 - ((i * 31) % 70)); clouds.add(g); } } scene.add(clouds);

// ---------- cast ----------
const SR = await makeStickRig(scene, './assets/rigs/Xbot.glb');
const CAST = {
  hero: SR.build({ blocky: true, skin: '#d9a47a', hair: '#2b1a10', hairStyle: 'short', shirt: '#e07b24', shirt2: '#b85e14', details: ['belt'], pants: '#3d4a6b', shoes: '#2a1d14', clip: 'idle' }, V(0, 0, 0), 0),
  friend: SR.build({ blocky: true, skin: '#c98d62', hair: '#151018', hairStyle: 'cap', hatCol: '#2f8f5b', shirt: '#f2cf2c', details: ['stripes'], shirt2: '#e0a91c', sleeves: 'short', pants: '#4a3a2e', shoes: '#1d1a18', clip: 'idle' }, V(0, 0, 0), 0),
  elder: SR.build({ blocky: true, skin: '#cf9a70', hair: '#d8d4cc', hairStyle: 'turban', hatCol: '#f2efe6', beard: '#e6e2da', shirt: '#7a5a3a', details: ['robe', 'belt'], robeCol: '#8a6a44', beltCol: '#5a3c22', shoes: '#4a3320', clip: 'idle' }, V(0, 0, 0), 0),
  girl: SR.build({ blocky: true, skin: '#e2b08a', hair: '#5a2e18', hairStyle: 'long', shirt: '#b0446a', shirt2: '#8e3354', details: ['buttons'], pants: '#2d3550', shoes: '#3a1f1a', clip: 'idle' }, V(0, 0, 0), 0),
  worker: SR.build({ blocky: true, skin: '#a8714c', hair: '#1b130e', hairStyle: 'bald', beard: '#1b130e', shirt: '#3f6fb5', details: ['vest', 'belt'], vestCol: '#5b4632', pants: '#5a5246', shoes: '#2a2018', clip: 'idle' }, V(0, 0, 0), 0),
  guide: SR.build({ blocky: true, skin: '#e0ac80', nur: true, shirt: '#f4efe2', details: ['robe'], robeCol: '#ece5d2', shoes: '#c9b98f', clip: 'idle' }, V(0, 0, 0), 0),
};
const ALL = Object.values(CAST);
const place = (c, x, z, ry = 0) => { c.root.visible = true; c.root.position.set(x, hgt(Math.round(x), Math.round(z)), z); c.root.rotation.y = ry; };
const act = (c, clip, t) => SR.clipAt(c, clip, t);
const face = (c, m) => SR.blockMood(c, m);
const look = (p, tg, fov = 40) => { camera.position.copy(p); camera.lookAt(tg); camera.fov = fov; camera.updateProjectionMatrix(); };

// ---------- shots (every shot moves) ----------
const SHOTS = []; const shot = (t0, fn) => SHOTS.push({ t0, fn });
let CAP = '';
if (Q.has('lineup')) {
  shot(0, (t) => { const k = Object.keys(CAST); k.forEach((n, i) => { const c = CAST[n]; place(c, -3.4 + i * 1.36, 3, 0); act(c, 'idle', 0.3 + i * 0.2); face(c, Q.get('mood') || 'calm'); });
    look(V(0, 1.7, 11.6 - t * 0.05), V(0, 1.1, 3), 44); });
} else {
  // 0–2.6 s establish: crane down over the village toward the path
  shot(0, (t) => { const u = eio(t / 2.6); place(CAST.hero, 0.2, -3 + t * 0.9, 0); act(CAST.hero, 'walk', t); face(CAST.hero, 'calm');
    place(CAST.elder, -5.2, -5.6, 0.5); act(CAST.elder, 'idle', t + 1); face(CAST.elder, 'calm'); place(CAST.worker, 3.2, -12.5, -0.4); act(CAST.worker, 'idle', t);
    look(V(lerp(9, 5, u), lerp(11, 4.2, u), lerp(10, 6.5, u)), V(0, 1, lerp(-6, -2, u)), 42); CAP = t > 0.5 ? 'BAKIN' : ''; });
  // 2.6–4.8 s: hero walks toward a low camera, slow push
  shot(2.6, (t) => { const k = t - 2.6, u = k / 2.2; place(CAST.hero, 0.2, -1.2 + k * 0.85, 0); act(CAST.hero, 'walk', t); face(CAST.hero, k > 1.2 ? 'talk' : 'calm');
    place(CAST.girl, 2.4, -4.5, -0.3); act(CAST.girl, 'idle', t); face(CAST.girl, 'calm');
    look(V(lerp(1.4, 1.0, u), 0.75, 4.8 - u * 0.4), V(0.2, 1.45, -0.6 + k * 0.85), 36); CAP = k > 0.4 ? 'HER BLOK' : ''; });
  // 4.8–6.8 s: reaction — friend turns, wide eyes, whip toward him
  shot(4.8, (t) => { const k = t - 4.8, u = eio(k / 2); place(CAST.friend, 1.2, 1.2, -0.9 + u * 0.4); act(CAST.friend, k < 0.6 ? 'idle' : 'agree', t); face(CAST.friend, k > 0.5 ? 'wide' : 'calm');
    place(CAST.hero, -0.4, 1.6, 0.8); act(CAST.hero, 'idle', t); face(CAST.hero, 'smug');
    const w = clamp((k - 0.45) / 0.3); look(V(lerp(-1.6, 2.6, eio(w)), 1.55, 4.6 - k * 0.2), V(lerp(-0.4, 1.2, eio(w)), 1.6, 1.4), 34); CAP = k > 0.5 ? 'NASIL?' : ''; });
  // 6.8–9 s: push-in on the hero, sky + sun behind
  shot(6.8, (t) => { const k = t - 6.8, u = eio(k / 2.2); place(CAST.hero, 0, 2, 0); act(CAST.hero, 'idle', t); face(CAST.hero, k > 0.8 ? 'happy' : 'calm');
    place(CAST.friend, 1.5, 1.4, -0.7); act(CAST.friend, 'idle', t); face(CAST.friend, 'smug');
    look(V(lerp(-0.6, -0.25, u), lerp(1.25, 1.45, u), lerp(5.4, 3.6, u)), V(0, 1.6, 2), 34); CAP = k > 0.3 ? 'İŞTE BÖYLE' : ''; });
}
const DUR = Q.has('lineup') ? 3 : 9;

// ---------- captions (one-word cards, Anton, white with a dark block shadow) ----------
const out = document.createElement('canvas'); out.width = WW; out.height = HH; const og = out.getContext('2d');
function caption(s) { if (!s) return; const fs = Math.round(WW * 0.12); og.font = `${fs}px Anton`; og.textAlign = 'center'; og.textBaseline = 'middle'; const x = WW / 2, y = HH * 0.72;
  og.fillStyle = '#1e1614'; og.fillText(s, x + fs * 0.06, y + fs * 0.06); og.lineWidth = fs * 0.1; og.strokeStyle = '#1e1614'; og.strokeText(s, x, y); og.fillStyle = '#ffffff'; og.fillText(s, x, y); }
function frame(t) { let i = 0; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0) i = k;
  ALL.forEach(c => (c.root.visible = false)); CAP = ''; SHOTS[i].fn(t); ALL.forEach(c => SR.updateLimbs(c));
  clouds.position.x = t * 0.6; const f = camera.position.clone(); f.y = 0; sun.target.position.copy(f); sun.position.copy(f).addScaledVector(SUNDIR, 40); const sc = sun.shadow.camera; sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 100; sc.updateProjectionMatrix();
  sunQ.position.copy(camera.position).addScaledVector(V(-0.35, 0.42, -0.84).normalize(), 120); sunQ.lookAt(camera.position);
  U.uTime.value = t; post.render(); og.drawImage(canvas, 0, 0); if (!Q.has('lineup') && !Q.has('nocap')) caption(CAP); return out.toDataURL('image/jpeg', 0.92); }
window.DUR = Math.min(DUR, +(Q.get('dur') || 1e9)); window.frame = frame; window.ready = true;
if (Q.has('live')) { document.body.appendChild(out); out.style.width = '100vw'; const t0 = performance.now(); const loop = () => { frame(((performance.now() - t0) / 1000) % window.DUR); requestAnimationFrame(loop); }; loop(); }
