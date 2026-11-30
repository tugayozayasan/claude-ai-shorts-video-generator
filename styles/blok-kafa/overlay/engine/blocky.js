// blocky.js — "blok kafa" voxel characters on the same Mixamo Xbot skeleton as stickrig.js.
// Cube head with an 8×8 pixel face, box torso, square arms/legs, nearest-filtered pixel textures, a thin dark box outline.
// Any Xbot clip / SR.pose / SR.clipAt drives them; call SR.updateLimbs(c) after posing (arms follow the bones from shoulder pivots).
//
//   const c = SR.build({ blocky: true, skin: '#e0ac80', hair: '#3b2414', hairStyle: 'short', shirt: '#2f7fd0', pants: '#3a3550', shoes: '#2a2018' }, pos, ry);
//   SR.blockMood(c, 'happy')   // calm | happy | wide | sad | angry | smug | talk | sleep
// Options: skin, hair, hairStyle (short|long|bald|cap|turban|hijab), hatCol, beard (colour), eyeCol, shirt, shirt2 (trim/sleeve),
//   sleeves (long|short), pants, shoes, details: [belt, tie, vest, buttons, stripes, robe, apron], tieCol, vestCol, beltCol, robeCol,
//   nur (faceless glowing head), headS (cube size, default 0.44), ink (outline in metres, default 0.012; 0 = none).
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const INK = '#1e1614';
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
function pix(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const set = (x, y, col, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }; draw(set, g, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
// subtle per-pixel noise so flat colours read as voxel "material", not plastic
const noisy = (set, w, h, col, amt = 0.06, seed = 1) => { let s = seed * 9301 + 7; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, shade(col, 1 - amt + R() * amt * 2)); };
const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, color: o.color || '#ffffff', emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 1 });

export const MOODS = ['calm', 'happy', 'wide', 'sad', 'angry', 'smug', 'talk', 'sleep'];
// front of the head, 8×8. Rows 0–1 belong to the hair (fringe), eyes on row 4, mouth on row 6 — own design, deadpan by default.
export function faceTex(o, mood = 'calm') {
  const sk = o.skin || '#e0ac80', hr = o.hair || '#3b2414', dk = shade(sk, 0.62), lid = shade(sk, 0.8), ey = o.eyeCol || '#1a1420', mo = '#5a2a22';
  return pix(8, 8, (set) => {
    if (o.nur) { noisy(set, 8, 8, '#fff6d8', 0.04, 3); return; }
    noisy(set, 8, 8, sk, 0.035, 5);
    const hs = o.hairStyle || 'short';
    if (hs === 'short') { set(0, 0, hr, 8, 1); set(0, 1, hr, 2, 1); set(6, 1, hr, 2, 1); set(3, 1, hr, 2, 1); }
    if (hs === 'long') { set(0, 0, hr, 8, 1); set(0, 1, hr, 3, 1); set(5, 1, hr, 3, 1); for (let y = 2; y < 7; y++) { set(0, y, hr); set(7, y, hr); } }
    if (hs === 'cap') { set(0, 0, o.hatCol || '#c8352f', 8, 2); }
    if (hs === 'turban') { set(0, 0, o.hatCol || '#f2efe6', 8, 2); set(0, 1, shade(o.hatCol || '#f2efe6', 0.85), 8, 1); }
    if (hs === 'hijab') { const hc = o.hatCol || '#3d5a6e'; set(0, 0, hc, 8, 2); for (let y = 2; y < 8; y++) { set(0, y, hc); set(7, y, hc); } set(1, 7, hc, 6, 1); }
    if (o.beard) { set(1, 6, o.beard, 6, 2); set(0, 5, o.beard, 1, 2); set(7, 5, o.beard, 1, 2); set(2, 5, o.beard); set(5, 5, o.beard); }
    // eyes (white + pupil, pupils toward the centre) under a heavy lid
    const eyes = (pupil = ey, lidOn = true) => { set(1, 4, '#f6f2ea'); set(2, 4, pupil); set(5, 4, pupil); set(6, 4, '#f6f2ea'); if (lidOn) { set(1, 3, lid, 2, 1); set(5, 3, lid, 2, 1); } };
    const mouth = (row, x0, w, col = mo) => set(x0, row, col, w, 1);
    if (mood === 'calm') { eyes(); mouth(6, 3, 2, dk); }
    if (mood === 'happy') { set(1, 4, ey, 2, 1); set(5, 4, ey, 2, 1); set(1, 3, '#00000000'); mouth(6, 2, 4); set(2, 5, mo); set(5, 5, mo); }
    if (mood === 'wide') { set(1, 3, '#f6f2ea', 2, 2); set(5, 3, '#f6f2ea', 2, 2); set(2, 4, ey); set(5, 4, ey); set(3, 6, mo, 2, 2); }
    if (mood === 'sad') { eyes(ey, false); set(1, 3, dk); set(6, 3, dk); mouth(6, 3, 2); set(2, 7, mo); set(5, 7, mo); }
    if (mood === 'angry') { eyes(ey, false); set(1, 2, dk); set(2, 3, dk); set(5, 3, dk); set(6, 2, dk); mouth(6, 2, 4); }
    if (mood === 'smug') { eyes(); mouth(6, 3, 3); set(6, 5, mo); }
    if (mood === 'talk') { eyes(); set(3, 6, mo, 2, 1); set(3, 7, '#c0453f', 2, 1); }
    if (mood === 'sleep') { set(1, 4, dk, 2, 1); set(5, 4, dk, 2, 1); mouth(6, 3, 2, dk); }
    if (o.beard && mood !== 'talk' && mood !== 'wide') set(3, 6, mo, 2, 1);
  });
}
function headTexs(o) { const sk = o.skin || '#e0ac80', hr = o.hair || '#3b2414', hs = o.hairStyle || 'short';
  const capC = o.hatCol || (hs === 'turban' ? '#f2efe6' : hs === 'hijab' ? '#3d5a6e' : '#c8352f');
  const top = hs === 'bald' ? sk : (hs === 'cap' || hs === 'turban' || hs === 'hijab') ? capC : hr;
  const side = (backRight) => pix(8, 8, (set) => { if (o.nur) { noisy(set, 8, 8, '#fff6d8', 0.04, 4); return; } noisy(set, 8, 8, sk, 0.035, 7);
    const bx = (x) => backRight ? x : 7 - x;   // x counted from the front edge
    if (hs === 'short') { set(0, 0, hr, 8, 2); for (let x = 4; x < 8; x++) set(bx(x), 2, hr); }
    if (hs === 'long') { set(0, 0, hr, 8, 2); for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) set(bx(x), y, hr); }
    if (hs === 'cap' || hs === 'turban') { set(0, 0, capC, 8, 2); if (hs === 'turban') set(0, 1, shade(capC, 0.85), 8, 1); }
    if (hs === 'hijab') noisy(set, 8, 8, capC, 0.04, 8);
    if (o.beard) { for (let x = 0; x < 4; x++) set(bx(x), 6, o.beard); set(bx(0), 5, o.beard); } });
  const back = pix(8, 8, (set) => { if (o.nur) { noisy(set, 8, 8, '#fff6d8', 0.04, 9); return; } noisy(set, 8, 8, hs === 'bald' ? sk : hs === 'hijab' ? capC : hr, 0.05, 11);
    if (hs === 'short') set(0, 6, sk, 8, 2); if (hs === 'cap' || hs === 'turban') { set(0, 0, capC, 8, 2); set(0, 5, sk, 8, 3); } });
  const topT = pix(8, 8, (set) => noisy(set, 8, 8, o.nur ? '#fff6d8' : top, 0.06, 13));
  const bot = pix(8, 8, (set) => noisy(set, 8, 8, o.nur ? '#fff6d8' : (hs === 'hijab' ? capC : sk), 0.03, 17));
  return { side, back, topT, bot }; }
function torsoTex(o, face) {   // face: front | back | side | top
  const sh = o.shirt || '#2f7fd0', s2 = o.shirt2 || shade(sh, 0.8), det = o.details || [], W = face === 'side' ? 4 : 8, H = face === 'top' ? 4 : 12;
  return pix(W, H, (set) => { noisy(set, W, H, det.includes('robe') ? (o.robeCol || sh) : sh, 0.05, face.length * 3 + 1); if (face === 'top') return;
    if (det.includes('stripes')) for (let y = 1; y < H; y += 3) set(0, y, s2, W, 1);
    if (face === 'front') { set(2, 0, o.skin || '#e0ac80', 4, 1); set(3, 1, o.skin || '#e0ac80', 2, 1);   // neckline
      if (det.includes('vest')) { const vc = o.vestCol || '#3a2c24'; for (let y = 0; y < H; y++) { set(0, y, vc, 2, 1); set(6, y, vc, 2, 1); } }
      if (det.includes('tie')) { const tc = o.tieCol || '#c8352f'; set(3, 1, tc, 2, 1); for (let y = 2; y < 8; y++) set(3, y, tc, 2, 1); set(3, 8, shade(tc, 0.8), 2, 1); }
      if (det.includes('buttons')) for (let y = 3; y < 10; y += 2) set(4, y, o.btn || '#e8d9a8');
      if (det.includes('apron')) { const ac = o.apronCol || '#efe9dc'; set(1, 4, ac, 6, 8); set(2, 3, ac, 4, 1); }
      if (det.includes('robe')) { set(3, 1, s2, 2, 11); } }
    if (face === 'side' && det.includes('vest')) for (let y = 0; y < H; y++) set(0, y, o.vestCol || '#3a2c24', 4, 1);
    if (det.includes('belt')) { set(0, 9, o.beltCol || '#3b2a1c', W, 1); if (face === 'front') set(3, 9, '#d9b84a', 2, 1); }
  }); }
function limbTex(top, bottom, rows, splitAt, extra) { return pix(4, rows, (set) => { for (let y = 0; y < rows; y++) set(0, y, y < splitAt ? top : bottom, 4, 1); if (extra) extra(set); }); }

export function buildBlocky(scene, gltf, bone, wp, SkeletonUtils, o, pos, ry) {
  const root = SkeletonUtils.clone(gltf.scene); scene.add(root);
  root.traverse(c => { if (c.isMesh || c.isSkinnedMesh) c.visible = false; });
  root.updateMatrixWorld(true);   // build in the bind pose at the origin, then move the root
  const B = n => bone(root, n), P = n => wp(B(n));
  const inkW = o.ink ?? 0.012, inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const box = (w, h, d, mats) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.castShadow = true; m.receiveShadow = true;
    if (inkW > 0) m.add(new THREE.Mesh(new THREE.BoxGeometry(w + inkW * 2, h + inkW * 2, d + inkW * 2), inkMat)); return m; };
  const sk = o.skin || '#e0ac80', sh = o.shirt || '#2f7fd0', robe = (o.details || []).includes('robe'), pantsC = robe ? (o.robeCol || sh) : (o.pants || '#3a3550'), shoeC = o.shoes || '#2a2018';
  const legW = 0.164, torsoW = 0.33, torsoD = 0.17, armW = 0.15;
  const hipY = P('LeftUpLeg').y, kneeY = P('LeftLeg').y, topY = 1.5;
  // torso (attached to Spine1 like the round rig)
  const tMats = [lam(torsoTex(o, 'side')), lam(torsoTex(o, 'side')), lam(torsoTex(o, 'top')), lam(torsoTex(o, 'top')), lam(torsoTex(o, 'front')), lam(torsoTex(o, 'back'))];
  const torso = new THREE.Group(); const tb = box(torsoW, topY - hipY + 0.02, torsoD, tMats); tb.position.set(0, (topY + hipY - 0.02) / 2, 0); torso.add(tb); B('Spine1').attach(torso);
  // legs: upper box on UpLeg, lower box (with shoe rows) on Leg — the Xbot hips already sit 0.082 m apart = one leg width
  const longS = (o.sleeves || 'long') === 'long';
  for (const sd of ['Left', 'Right']) { const x = P(sd + 'UpLeg').x;
    const ut = lam(limbTex(pantsC, pantsC, 6, 6)), lt = lam(limbTex(pantsC, shoeC, 6, robe ? 3 : 5)), sole = lam(pix(4, 4, s => noisy(s, 4, 4, shade(shoeC, 0.8), 0.05, 2)));
    const up = box(legW, hipY - kneeY, legW, [ut, ut, ut, ut, ut, ut]); up.position.set(x, (hipY + kneeY) / 2, 0); B(sd + 'UpLeg').attach(up);
    const lo = box(legW, kneeY, legW, [lt, lt, ut, sole, lt, lt]); lo.position.set(x, kneeY / 2, 0); B(sd + 'Leg').attach(lo);
    const kn = box(legW * 0.98, legW * 0.98, legW * 0.98, [ut, ut, ut, ut, ut, ut]); kn.position.set(x, kneeY, 0); B(sd + 'Leg').attach(kn); }
  // arms: pivots on the torso shoulders (Minecraft-like, outside the narrow Xbot shoulders); boxes follow the arm bones' rotation
  const armLu = 0.29, armLl = 0.29, arms = [];
  for (const sd of ['Left', 'Right']) { const s = sd === 'Left' ? 1 : -1;
    const sleeve = o.shirt2 && !robe ? o.shirt2 : sh;
    const ut = lam(limbTex(sleeve, longS ? sleeve : sk, 6, longS ? 6 : 2)), lt = lam(limbTex(longS ? sleeve : sk, sk, 6, longS ? 4 : 0)), topM = lam(pix(4, 4, st => noisy(st, 4, 4, sleeve, 0.05, 3))), handM = lam(pix(4, 4, st => noisy(st, 4, 4, sk, 0.03, 4)));
    const pivot = new THREE.Object3D(); pivot.position.set(s * (torsoW / 2 + armW / 2 + 0.004), topY - armW / 2, tb.position.z); torso.add(pivot);
    const G = new THREE.Group(); pivot.add(G); const um = box(armW, armLu + armW / 2, armW, [ut, ut, topM, ut, ut, ut]); um.geometry.translate(0, -(armLu - armW / 2) / 2, 0); um.children[0]?.geometry.translate(0, -(armLu - armW / 2) / 2, 0); um.rotation.z = s * Math.PI / 2; G.add(um);
    const H = new THREE.Group(); H.position.set(s * armLu, 0, 0); G.add(H); const lm = box(armW * 0.98, armLl, armW * 0.98, [lt, lt, lt, handM, lt, lt]); lm.geometry.translate(0, -armLl / 2, 0); lm.children[0]?.geometry.translate(0, -armLl / 2, 0); lm.rotation.z = s * Math.PI / 2; H.add(lm);
    const jt = box(armW * 0.97, armW * 0.97, armW * 0.97, [lt, lt, lt, lt, lt, lt]); jt.rotation.z = s * Math.PI / 2; H.add(jt);
    arms.push({ G, H, pivot, arm: B(sd + 'Arm'), fore: B(sd + 'ForeArm'), qa0: B(sd + 'Arm').getWorldQuaternion(new THREE.Quaternion()), qf0: B(sd + 'ForeArm').getWorldQuaternion(new THREE.Quaternion()) }); }
  // head cube on the Head bone, bottom on the shoulders
  const S = o.headS || 0.44, ht = headTexs(o), front = lam(faceTex(o, 'calm'), o.nur ? { emissive: '#fff1c0', ei: 1.6 } : {});
  const glow = o.nur ? { emissive: '#fff1c0', ei: 1.6 } : {};
  const hMats = [lam(ht.side(true), glow), lam(ht.side(false), glow), lam(ht.topT, glow), lam(ht.bot, glow), front, lam(ht.back, glow)];
  const head = new THREE.Group(); const hm = box(S, S, S, hMats); hm.position.set(0, topY + S / 2 + 0.005, P('Head').z + 0.01); head.add(hm);
  if (o.hairStyle === 'cap') { const brim = box(S * 0.9, 0.035, S * 0.32, lam(pix(4, 4, st => noisy(st, 4, 4, shade(o.hatCol || '#c8352f', 0.85), 0.05, 6)))); brim.position.set(0, topY + S * 0.8, hm.position.z + S / 2 + S * 0.15); head.add(brim); }
  if (o.hairStyle === 'turban') { const tw = lam(pix(8, 4, st => { noisy(st, 8, 4, o.hatCol || '#f2efe6', 0.05, 7); st(0, 1, shade(o.hatCol || '#f2efe6', 0.82), 8, 1); }));
    const tbx = box(S * 1.1, S * 0.34, S * 1.1, tw); tbx.position.set(0, topY + S * 0.94, hm.position.z); head.add(tbx); }
  if (o.nur) { const L = new THREE.PointLight('#ffe7b0', 1.2, 3.5, 2); L.position.set(0, topY + S / 2, 0.4); head.add(L); }
  B('Head').attach(head);
  root.position.copy(pos); root.rotation.y = ry; root.updateMatrixWorld(true);
  const mixer = new THREE.AnimationMixer(root); const actions = Object.fromEntries(gltf.animations.map(a => [a.name, mixer.clipAction(a)]));
  if (o.clip) { actions[o.clip].play(); mixer.setTime(o.at || 0); }
  const c = { dyn: [], root, head, hm, faceMesh: front ? { material: front } : null, mixer, actions, bone: n => bone(root, n), opts: o, blocky: { arms, front, faces: {} } };
  updateBlocky(c); return c;
}
const _qp = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _t = new THREE.Quaternion();
export function updateBlocky(c) { c.root.updateMatrixWorld(true);
  for (const A of c.blocky.arms) { A.pivot.getWorldQuaternion(_qp); A.arm.getWorldQuaternion(_qa); A.fore.getWorldQuaternion(_qf);
    _t.copy(_qa).multiply(A.qa0.clone().invert());   // world delta of the upper arm since the bind pose
    A.G.quaternion.copy(_qp).invert().multiply(_t);
    A.H.quaternion.copy(_t).invert().multiply(_qf.multiply(A.qf0.clone().invert())); } }
export function blockMood(c, mood) { const B = c.blocky; if (!B || c.opts.nur) return; B.faces[mood] ||= faceTex(c.opts, mood); B.front.map = B.faces[mood]; }
