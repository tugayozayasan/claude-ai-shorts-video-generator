// cover.js — Panelde kapak çizimi. Her stilin kendi sahnesi var (egg, voxel, silhouette, cartoon3d).
// Yumurta kafa (egg) sahnesi, stilin ölçülmüş kuralları (STIL_KITABI / analiz/karakter.md):
// baş genişliği > yüksekliği, sivri tepe, dolgun çene; alt çizgi üsttekinin ~3 katı kalın; gözler bir kapak çizgisinden
// sarkan koyu diskin alt yarısı, 0.28 baş genişliği aralıklı; gölge lavanta hilal; saf siyah yok, karakter mürekkebi #2a1a2c,
// dünya mürekkebi #0b0a0c ince; görünür tek sıcak ışık kaynağı + soğuk lacivert/mor dolgu.

const PLUM = '#2a1a2c', INK = '#0b0a0c';

export function drawCover(ctx, W, H, o = {}) {
  const { text = '', bg = null, accent = '#ffb347', brand = true, lang = 'tr', scene = 'egg' } = o;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (bg) drawImageCover(ctx, bg, W, H);
  else ({ voxel: drawVoxel, silhouette: drawSilhouette, cartoon3d: drawCartoon3D }[scene] || drawScene)(ctx, W, H, accent);
  // başlık için üstte okunurluk degrade
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
  g.addColorStop(0, 'rgba(20,16,44,.72)'); g.addColorStop(1, 'rgba(20,16,44,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.45);
  if (text) drawTitle(ctx, W, H, text, accent, lang);
  if (brand) drawBrand(ctx, W, H);
  ctx.restore();
}

function drawImageCover(ctx, img, W, H) {
  const s = Math.max(W / img.width, H / img.height);
  const w = img.width * s, h = img.height * s;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

// ---------------- sahne ----------------
function drawScene(ctx, W, H, accent) {
  const U = Math.min(W, H);           // ölçek birimi
  const vertical = H > W;
  const horizon = H * (vertical ? 0.66 : 0.70);
  const lamp = { x: W * (vertical ? 0.78 : 0.74), y: H * (vertical ? 0.36 : 0.30) };

  // gökyüzü / arka duvar: soğuk lacivert → mor (saf siyah yok)
  let g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#1a2050'); g.addColorStop(.6, '#33306a'); g.addColorStop(1, '#4b3f7e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon);

  // duvar deseni: hafif çini bandı (açık dolgu, ince koyu çizgi)
  const bandY = horizon - U * 0.30, bandH = U * 0.11;
  ctx.fillStyle = '#5b70b5'; ctx.fillRect(0, bandY, W, bandH);
  ctx.strokeStyle = 'rgba(11,10,12,.55)'; ctx.lineWidth = Math.max(1.5, U * 0.0025);
  ctx.strokeRect(-2, bandY, W + 4, bandH);
  const step = bandH * 1.1;
  for (let x = step / 2; x < W + step; x += step) {
    ctx.fillStyle = '#9fb3ea';
    tulip(ctx, x, bandY + bandH / 2, bandH * 0.36);
  }
  // pencere: ay ışığı (soğuk dolgu kaynağı)
  const win = { x: W * (vertical ? 0.16 : 0.12), y: H * (vertical ? 0.2 : 0.16), w: U * 0.22, h: U * 0.34 };
  ctx.fillStyle = '#2b3e86'; archPath(ctx, win.x, win.y, win.w, win.h); ctx.fill();
  const mg = ctx.createRadialGradient(win.x + win.w * .62, win.y + win.h * .32, 0, win.x + win.w * .62, win.y + win.h * .32, win.w * .5);
  mg.addColorStop(0, '#dfe8ff'); mg.addColorStop(.18, '#dfe8ff'); mg.addColorStop(.22, 'rgba(160,185,255,.5)'); mg.addColorStop(1, 'rgba(120,150,255,0)');
  ctx.save(); archPath(ctx, win.x, win.y, win.w, win.h); ctx.clip(); ctx.fillStyle = mg; ctx.fillRect(win.x, win.y, win.w, win.h); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, U * 0.0032); archPath(ctx, win.x, win.y, win.w, win.h); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, U * .0022); ctx.beginPath(); ctx.moveTo(win.x + win.w / 2, win.y + win.w * .5); ctx.lineTo(win.x + win.w / 2, win.y + win.h); ctx.stroke();

  // zemin
  g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#3d3a78'); g.addColorStop(1, '#262457');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.strokeStyle = 'rgba(11,10,12,.8)'; ctx.lineWidth = Math.max(2, U * 0.0032);
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(W, horizon); ctx.stroke();
  ctx.strokeStyle = 'rgba(25,22,60,.55)'; ctx.lineWidth = Math.max(1, U * 0.0018);
  for (let i = 1; i < 7; i++) { const y = horizon + (H - horizon) * (i / 7) ** 1.6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // sıcak ışık havuzu zeminde
  const pool = ctx.createRadialGradient(lamp.x - U * .1, horizon + (H - horizon) * .35, 0, lamp.x - U * .1, horizon + (H - horizon) * .35, U * .55);
  pool.addColorStop(0, hexA(accent, .55)); pool.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = pool; ctx.fillRect(0, horizon, W, H - horizon);

  // karakter
  const headW = U * (vertical ? 0.36 : 0.30);
  const cx = W * (vertical ? 0.42 : 0.40);
  const headCy = vertical ? H * 0.47 : H * 0.42;
  const footY = vertical ? H * 0.86 : H * 0.98;
  // gölge: ışığın tersine zemine
  ctx.save(); ctx.translate(cx - headW * 0.55, footY); ctx.scale(1, .22); ctx.rotate(-.15);
  ctx.fillStyle = 'rgba(18,14,48,.55)'; ctx.beginPath(); ctx.ellipse(0, 0, headW * .85, headW * .55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  drawBody(ctx, cx, headCy + headW * 0.36, footY, headW, accent, lamp);
  drawHead(ctx, cx, headCy, headW, lamp);

  // lamba (görünür ışık kaynağı) + geniş yumuşak parıltı
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, U * .003);
  ctx.beginPath(); ctx.moveTo(lamp.x, 0); ctx.lineTo(lamp.x, lamp.y - U * .05); ctx.stroke();
  const glow = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, U * .42);
  glow.addColorStop(0, 'rgba(255,240,200,1)'); glow.addColorStop(.08, hexA(accent, .95)); glow.addColorStop(.25, hexA(accent, .38)); glow.addColorStop(1, hexA(accent, 0));
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; ctx.fillRect(lamp.x - U * .45, lamp.y - U * .45, U * .9, U * .9); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.ellipse(lamp.x, lamp.y, U * .035, U * .045, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, U * .0025);
  ctx.beginPath(); ctx.moveTo(lamp.x - U * .05, lamp.y - U * .05); ctx.lineTo(lamp.x + U * .05, lamp.y - U * .05); ctx.lineTo(lamp.x + U * .035, lamp.y - U * .03); ctx.lineTo(lamp.x - U * .035, lamp.y - U * .03); ctx.closePath(); ctx.fillStyle = '#6b4a2b'; ctx.fill(); ctx.stroke();

  // ön plan bulanık nesne (lens önünde, çerçeveleme)
  ctx.save(); ctx.filter = `blur(${Math.round(U * .012)}px)`; ctx.fillStyle = '#20204d';
  ctx.beginPath(); ctx.ellipse(W * .98, H * .97, U * .28, U * .2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawBody(ctx, cx, top, footY, hw, accent, lamp) {
  const w = hw * 0.78, h = footY - top;
  // kaftan: soğuk renk (sıcak ışığa karşı), plum dış çizgi
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w * .32, top);
  ctx.quadraticCurveTo(cx - w * .62, top + h * .5, cx - w * .55, footY);
  ctx.lineTo(cx + w * .55, footY);
  ctx.quadraticCurveTo(cx + w * .62, top + h * .5, cx + w * .32, top);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
  g.addColorStop(0, '#1f6f78'); g.addColorStop(1, '#3aa3a0');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = PLUM; ctx.lineWidth = hw * 0.03; ctx.lineJoin = 'round'; ctx.stroke();
  // kuşak
  ctx.fillStyle = accent; ctx.fillRect(cx - w * .48, top + h * .38, w * .96, h * .05);
  ctx.lineWidth = hw * .015; ctx.strokeRect(cx - w * .48, top + h * .38, w * .96, h * .05);
  // kol: ışığa doğru kalkmış, ışığı gösterir
  ctx.lineCap = 'round'; ctx.strokeStyle = PLUM; ctx.lineWidth = hw * .075;
  const sx = cx + w * .38, sy = top + h * .1;
  const hx = cx + w * 1.05, hy = top - h * .06;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx + w * .9, sy + h * .02, hx, hy); ctx.stroke();
  ctx.fillStyle = PLUM; ctx.beginPath(); ctx.arc(hx, hy, hw * .05, 0, Math.PI * 2); ctx.fill();
  // diğer kol
  ctx.beginPath(); ctx.moveTo(cx - w * .38, sy); ctx.quadraticCurveTo(cx - w * .7, top + h * .3, cx - w * .55, top + h * .45); ctx.stroke();
  ctx.restore();
}

// baş: genişlik > yükseklik, sivri tepe, dolgun çene, bakış yönüne şişkinlik
function headPath(ctx, cx, cy, w, look = 1) {
  const h = w * 0.84, hw = w / 2, hh = h / 2, L = look * w * 0.04;
  ctx.beginPath();
  ctx.moveTo(cx + L * .5, cy - hh);                                                  // tepe (hafif sivri)
  ctx.bezierCurveTo(cx + hw * .55 + L, cy - hh * 1.0, cx + hw * 1.04 + L, cy - hh * .45, cx + hw + L, cy + hh * .1);
  ctx.bezierCurveTo(cx + hw * .98 + L, cy + hh * .75, cx + hw * .6, cy + hh * 1.02, cx, cy + hh);  // dolgun çene
  ctx.bezierCurveTo(cx - hw * .6, cy + hh * 1.02, cx - hw * .98, cy + hh * .75, cx - hw, cy + hh * .1);
  ctx.bezierCurveTo(cx - hw * 1.02, cy - hh * .45, cx - hw * .5, cy - hh * 1.0, cx + L * .5, cy - hh);
  ctx.closePath();
}

function drawHead(ctx, cx, cy, w, lamp) {
  const look = 1;                      // ışığa / sağa bakar
  // ağır alt çizgi: aşağı kaydırılmış plum dolgu (alt ~3×, üst ince)
  ctx.save();
  ctx.fillStyle = PLUM;
  headPath(ctx, cx, cy + w * .018, w * 1.035, look); ctx.fill();
  headPath(ctx, cx, cy - w * .004, w * 1.012, look); ctx.fill();
  // beyaz baş
  headPath(ctx, cx, cy, w, look); ctx.fillStyle = '#ffffff'; ctx.fill();
  // lavanta hilal gölge (ışığın tersi)
  ctx.save(); headPath(ctx, cx, cy, w, look); ctx.clip();
  ctx.fillStyle = '#e4dcf0';
  ctx.beginPath(); ctx.rect(cx - w, cy - w, w * 2, w * 2);
  ctx.ellipse(cx + w * .1, cy - w * .05, w * .58, w * .5, 0, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  // ışık tarafında sıcak kenar
  const rim = ctx.createLinearGradient(cx + w * .3, 0, cx + w * .52, 0);
  rim.addColorStop(0, 'rgba(255,220,160,0)'); rim.addColorStop(1, 'rgba(255,214,150,.35)');
  ctx.fillStyle = rim; ctx.fillRect(cx, cy - w, w, w * 2);
  ctx.restore();

  // yüz: bakış yönüne kaymış
  const fx = cx + w * .07, fy = cy + w * .02;
  const gap = w * .28, er = w * .085;
  for (const s of [-1, 1]) {
    const ex = fx + s * gap / 2, ey = fy - w * .02;
    // göz: kapak çizgisinden sarkan diskin alt yarısı (şaşkın-merak: biraz daha açık)
    ctx.fillStyle = PLUM;
    ctx.beginPath(); ctx.moveTo(ex - er, ey); ctx.arc(ex, ey, er, 0, Math.PI, false); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + er * .35, ey + er * .35, er * .2, 0, Math.PI * 2); ctx.fill();
    // kapak çizgisi
    ctx.strokeStyle = PLUM; ctx.lineCap = 'round'; ctx.lineWidth = w * .022;
    ctx.beginPath(); ctx.moveTo(ex - er * 1.2, ey + er * .05); ctx.quadraticCurveTo(ex, ey - er * .25, ex + er * 1.2, ey + er * .05); ctx.stroke();
    // kaş (yukarıda, meraklı)
    ctx.lineWidth = w * .026;
    ctx.beginPath(); ctx.moveTo(ex - er * 1.05, ey - er * 1.6 + s * er * .1); ctx.quadraticCurveTo(ex, ey - er * 2.25, ex + er * 1.05, ey - er * 1.75 - s * er * .1); ctx.stroke();
  }
  // ağız: küçük şaşkın "o" yerine yarım gülümseme
  ctx.strokeStyle = PLUM; ctx.lineWidth = w * .022;
  ctx.beginPath(); ctx.moveTo(fx - w * .07, fy + w * .2); ctx.quadraticCurveTo(fx + w * .01, fy + w * .27, fx + w * .1, fy + w * .18); ctx.stroke();
  ctx.restore();
}

function archPath(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w * .5);
  ctx.quadraticCurveTo(x, y, x + w / 2, y - w * .12); ctx.quadraticCurveTo(x + w, y, x + w, y + w * .5);
  ctx.lineTo(x + w, y + h); ctx.closePath();
}
function tulip(ctx, x, y, r) {            // sekiz köşeli yıldız (çini motifi): açık dolgu, ince koyu çizgi
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 8, rr = i % 2 ? r * .52 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(11,10,12,.5)'; ctx.lineWidth = Math.max(1, r * .08); ctx.stroke();
}

// ---------------- başlık ----------------
function drawTitle(ctx, W, H, text, accent, lang) {
  const up = text.toLocaleUpperCase(lang === 'tr' || lang === 'az' ? 'tr-TR' : lang);
  const maxW = W * 0.88;
  let size = Math.round(Math.min(W, H) * (H > W ? 0.13 : 0.12));
  const font = s => `900 ${s}px "Arial Black", "Segoe UI Black", "Helvetica Neue", system-ui, sans-serif`;
  let lines;
  for (; size > 24; size -= 4) {
    ctx.font = font(size);
    lines = wrap(ctx, up, maxW);
    if (lines.length <= 3 && lines.every(l => ctx.measureText(l).width <= maxW)) break;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const lh = size * 1.08;
  const top = H * (H > W ? 0.1 : 0.12) + lh / 2;
  lines.forEach((l, i) => {
    const y = top + i * lh;
    ctx.font = font(size);
    ctx.lineWidth = size * 0.2; ctx.strokeStyle = PLUM; ctx.strokeText(l, W / 2, y);
    ctx.fillStyle = i === lines.length - 1 && lines.length > 1 ? accent : '#ffffff';
    ctx.fillText(l, W / 2, y);
  });
}
function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/); const lines = []; let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
function drawBrand(ctx, W, H) {
  const s = Math.round(Math.min(W, H) * 0.026);
  ctx.font = `700 ${s}px Manrope, "Helvetica Neue", system-ui, sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillText('asantekdigital.com', W - s, H - s);
}
function hexA(hex, a) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}


// ================= BLOK KAFA: voksel dünya =================
function drawVoxel(ctx, W, H, accent) {
  const U = Math.min(W, H), v = H > W;
  const B = Math.round(U / (v ? 9 : 10));            // blok boyu
  const ground = Math.round((v ? .70 : .74) * H / B) * B;
  // gökyüzü
  let g = ctx.createLinearGradient(0, 0, 0, ground);
  g.addColorStop(0, '#5aa7ff'); g.addColorStop(.7, '#9fd3ff'); g.addColorStop(1, '#ffe3a8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, ground);
  // kare güneş + parıltı
  const sx = W * .78, sy = H * (v ? .3 : .26), ss = B * 1.3;
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, B * 4);
  glow.addColorStop(0, 'rgba(255,240,170,.9)'); glow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - B * 4, sy - B * 4, B * 8, B * 8);
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(sx - ss / 2, sy - ss / 2, ss, ss);
  ctx.fillStyle = '#ffe066'; ctx.fillRect(sx - ss / 3, sy - ss / 3, ss / 1.5, ss / 1.5);
  // düz bulutlar
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (const [cx, cy, w] of [[.18, .2, 3], [.55, .14, 2], [.9, .42, 2]]) {
    ctx.fillRect(W * cx - B * w / 2, H * cy, B * w, B * .5);
    ctx.fillRect(W * cx - B * (w - 1) / 2, H * cy - B * .35, B * (w - 1), B * .4);
  }
  // uzak tepeler (bloklu)
  ctx.fillStyle = '#6fb86a';
  for (let x = 0; x < W; x += B) { const h = (Math.sin(x * .013) * .5 + .5) * B * 2 + B; ctx.fillRect(x, ground - h, B, h); }
  // zemin: çimen + toprak blokları, piksel dokulu
  const rnd = seeded(7);
  for (let y = ground; y < H + B; y += B) for (let x = 0; x < W + B; x += B) {
    const grass = y === ground;
    block(ctx, x, y, B, grass ? '#5fbf3f' : '#8a5a34', grass ? '#4aa52f' : '#6f4527', rnd, grass ? '#7ad35a' : '#a06a3f');
    if (grass) { ctx.fillStyle = '#8a5a34'; ctx.fillRect(x, y + B * .45, B, B * .55); ctx.fillStyle = '#5fbf3f'; for (let i = 0; i < 4; i++) ctx.fillRect(x + B * i / 4, y + B * .45, B / 4, B * (rnd() * .25)); }
  }
  // küp ağaçlar
  for (const tx of v ? [.1, .9] : [.06, .9]) {
    const x = Math.round(W * tx / B) * B;
    for (let i = 1; i <= 3; i++) block(ctx, x, ground - B * i, B, '#7a5230', '#5e3d22', rnd, '#8e6239');
    for (let yy = -6; yy <= -4; yy++) for (let xx = -1; xx <= 1; xx++) block(ctx, x + xx * B, ground + yy * B, B, '#3f9a3a', '#2f7d2c', rnd, '#57b350');
  }
  // karakter: küp kafa, 8×8 piksel yüz
  const cx = W * (v ? .5 : .42), feet = ground, hs = B * (v ? 1.7 : 1.6);
  const legH = hs * .9, bodyH = hs * 1.05, bw = hs * .95;
  const top = feet - legH - bodyH - hs;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(cx - bw * .7, feet - B * .12, bw * 1.4, B * .2);
  box(ctx, cx - bw / 2, feet - legH, bw / 2 - 2, legH, '#2d6a4f');
  box(ctx, cx + 2, feet - legH, bw / 2 - 2, legH, '#2d6a4f');
  box(ctx, cx - bw / 2, feet - legH - bodyH, bw, bodyH, '#e4572e');
  ctx.fillStyle = '#f4a259'; ctx.fillRect(cx - bw * .08, feet - legH - bodyH, bw * .16, bodyH * .5);
  box(ctx, cx - bw / 2 - hs * .32, feet - legH - bodyH, hs * .32, bodyH * .95, '#e0a77c');      // kol
  ctx.save(); ctx.translate(cx + bw / 2, feet - legH - bodyH + 4); ctx.rotate(-1.1); box(ctx, 0, 0, hs * .32, bodyH * .95, '#e0a77c'); ctx.restore(); // kalkan kol
  // kafa
  const hx = cx - hs / 2, hy = top, px = hs / 8;
  const face = ['HHHHHHHH', 'HHHHHHHH', 'HHSSSSHH', 'SEWSSEWS', 'SSSSSSSS', 'SMSSSSMS', 'SSMMMMSS', 'SSSSSSSS'];
  const col = { H: '#f2c14e', S: '#f1c8a0', W: '#ffffff', E: '#1f6f50', M: '#8c2f39' };
  face.forEach((row, r) => [...row].forEach((c, k) => { ctx.fillStyle = col[c]; ctx.fillRect(hx + k * px, hy + r * px, px + .5, px + .5); }));
  ctx.lineWidth = Math.max(3, U * .006); ctx.strokeStyle = '#1b1410'; ctx.strokeRect(hx, hy, hs, hs);
  // vurgu rengiyle bir ünlem bloğu
  const ex = cx + bw * 1.15, ey = top - B * .9;
  ctx.fillStyle = accent; ctx.fillRect(ex, ey, B * .45, B * 1.2); ctx.fillRect(ex, ey + B * 1.45, B * .45, B * .45);
  ctx.strokeStyle = '#1b1410'; ctx.lineWidth = Math.max(2, U * .004); ctx.strokeRect(ex, ey, B * .45, B * 1.2); ctx.strokeRect(ex, ey + B * 1.45, B * .45, B * .45);
}
function block(ctx, x, y, s, base, dark, rnd, light) {
  ctx.fillStyle = base; ctx.fillRect(x, y, s, s);
  const p = s / 8;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const r = rnd(); if (r < .18) { ctx.fillStyle = dark; ctx.fillRect(x + i * p, y + j * p, p, p); } else if (r > .9) { ctx.fillStyle = light; ctx.fillRect(x + i * p, y + j * p, p, p); } }
  ctx.strokeStyle = 'rgba(20,14,10,.55)'; ctx.lineWidth = Math.max(1.5, s * .03); ctx.strokeRect(x + .5, y + .5, s - 1, s - 1);
}
function box(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#1b1410'; ctx.lineWidth = Math.max(3, Math.min(w, h) * .05); ctx.strokeRect(x, y, w, h); }
function seeded(n) { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ================= SİLÜET: gece sokağı, kenar ışıklı çöp adam =================
function drawSilhouette(ctx, W, H, accent) {
  const U = Math.min(W, H), v = H > W;
  let g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d2140'); g.addColorStop(.55, '#3a3358'); g.addColorStop(1, '#2a2440');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // ay
  const mx = W * .78, my = H * (v ? .3 : .22);
  const mg = ctx.createRadialGradient(mx, my, 0, mx, my, U * .25); mg.addColorStop(0, 'rgba(255,248,220,.9)'); mg.addColorStop(.12, 'rgba(255,248,220,.9)'); mg.addColorStop(.14, 'rgba(255,240,200,.25)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
  // binalar (düz boyalı) + sıcak pencereler
  const base = H * (v ? .74 : .78), rnd = seeded(11);
  const bw = U * .22;
  for (let x = -bw * .3, i = 0; x < W; x += bw * (.9 + rnd() * .3), i++) {
    const h = U * (.35 + rnd() * .35), w = bw * (.85 + rnd() * .3);
    ctx.fillStyle = i % 2 ? '#2b2747' : '#332e52'; ctx.fillRect(x, base - h, w, h);
    for (let wy = base - h + U * .04; wy < base - U * .06; wy += U * .07) for (let wx = x + w * .12; wx < x + w - w * .2; wx += w * .28) {
      const lit = rnd() < .38; ctx.fillStyle = lit ? 'rgba(255,196,110,.9)' : 'rgba(20,18,40,.55)'; ctx.fillRect(wx, wy, w * .16, U * .04);
    }
  }
  // sokak lambası ışık havuzu
  const lx = W * .2;
  ctx.fillStyle = '#16142a'; ctx.fillRect(lx - U * .006, base - U * .4, U * .012, U * .4);
  const lg = ctx.createRadialGradient(lx, base - U * .4, 0, lx, base - U * .4, U * .35); lg.addColorStop(0, 'rgba(255,190,100,.55)'); lg.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#221f3a'; ctx.fillRect(0, base, W, H - base);
  const pg = ctx.createRadialGradient(W * .45, base, 0, W * .45, base, U * .5); pg.addColorStop(0, hexA(accent, .35)); pg.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = pg; ctx.fillRect(0, base, W, H - base);
  // çöp adam: önce kenar ışığı (sıcak, kaydırılmış), sonra siyah silüet
  const cx = W * .45, hr = U * .085, top = base - U * .62;
  const fig = (dx, dy, c) => {
    ctx.save(); ctx.translate(dx, dy); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineWidth = U * .028;
    ctx.beginPath(); ctx.arc(cx, top + hr, hr, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cx - U * .07, top + hr * 2.1, U * .14, U * .22, U * .04); ctx.fill();         // kapüşonlu gövde
    ctx.beginPath(); ctx.moveTo(cx - U * .035, top + hr * 2.1 + U * .21); ctx.lineTo(cx - U * .05, base - U * .01);
    ctx.moveTo(cx + U * .035, top + hr * 2.1 + U * .21); ctx.lineTo(cx + U * .055, base - U * .01);
    ctx.moveTo(cx + U * .06, top + hr * 2.3); ctx.lineTo(cx + U * .16, top + hr * 1.5); ctx.stroke();               // kalkan kol
    ctx.restore();
  };
  fig(U * .008, -U * .004, accent);
  fig(0, 0, '#0b0a12');
  // yüz işaretleri (beyaz)
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx - hr * .35, top + hr * .9, hr * .12, hr * .16, 0, 0, Math.PI * 2); ctx.ellipse(cx + hr * .35, top + hr * .9, hr * .12, hr * .16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = U * .008; ctx.beginPath(); ctx.arc(cx, top + hr * 1.15, hr * .4, .2 * Math.PI, .8 * Math.PI); ctx.stroke();
  // sinema bantları
  ctx.fillStyle = '#05050a'; const lb = H * (v ? .055 : .07); ctx.fillRect(0, 0, W, lb); ctx.fillRect(0, H - lb, W, lb);
  // vinyet
  const vg = ctx.createRadialGradient(W / 2, H / 2, U * .3, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ================= 3B KARİKATÜR: ofis, beyaz yuvarlak kafa, armut gövde =================
function drawCartoon3D(ctx, W, H, accent) {
  const U = Math.min(W, H), v = H > W;
  let g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1f5f5a'); g.addColorStop(.62, '#2c7a72'); g.addColorStop(.62, '#7a5236'); g.addColorStop(1, '#5a3a25');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const floor = H * .62;
  // pencere + ışık
  const wx = W * .62, wy = H * (v ? .22 : .14), ww = U * .32, wh = U * .3;
  ctx.fillStyle = '#bfe6ff'; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = '#e8f6ff'; for (let i = 0; i < 4; i++) ctx.fillRect(wx + ww * (.08 + i * .23), wy + wh * .15, ww * .14, wh * (.3 + (i % 2) * .4));
  ctx.strokeStyle = '#e9e2d4'; ctx.lineWidth = U * .02; ctx.strokeRect(wx, wy, ww, wh);
  const lg = ctx.createRadialGradient(wx + ww / 2, floor, 0, wx + ww / 2, floor, U * .6); lg.addColorStop(0, 'rgba(255,230,180,.35)'); lg.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  // masa
  ctx.fillStyle = '#d9a46a'; ctx.fillRect(W * .05, floor - U * .02, U * .45, U * .05);
  ctx.fillStyle = '#b07d48'; ctx.fillRect(W * .07, floor + U * .03, U * .035, U * .2); ctx.fillRect(W * .05 + U * .4, floor + U * .03, U * .035, U * .2);
  ctx.fillStyle = '#2a2d38'; ctx.fillRect(W * .1, floor - U * .16, U * .2, U * .13); ctx.fillStyle = '#7fd0ff'; ctx.fillRect(W * .11, floor - U * .15, U * .18, U * .11);
  // karakter
  const cx = W * (v ? .55 : .45), feet = H * (v ? .86 : .95), hr = U * .13;
  const shadow = ctx.createRadialGradient(cx, feet, 0, cx, feet, U * .2); shadow.addColorStop(0, 'rgba(0,0,0,.4)'); shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadow; ctx.fillRect(cx - U * .25, feet - U * .06, U * .5, U * .12);
  ctx.strokeStyle = '#2b2b33'; ctx.lineCap = 'round'; ctx.lineWidth = U * .018;
  ctx.beginPath(); ctx.moveTo(cx - U * .05, feet - U * .22); ctx.lineTo(cx - U * .06, feet); ctx.moveTo(cx + U * .05, feet - U * .22); ctx.lineTo(cx + U * .07, feet); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - U * .1, feet - U * .4); ctx.quadraticCurveTo(cx - U * .2, feet - U * .32, cx - U * .17, feet - U * .2);
  ctx.moveTo(cx + U * .1, feet - U * .42); ctx.quadraticCurveTo(cx + U * .22, feet - U * .5, cx + U * .2, feet - U * .62); ctx.stroke();
  // armut gövde (gölgeli)
  const bg = ctx.createLinearGradient(cx - U * .14, 0, cx + U * .14, 0); bg.addColorStop(0, '#d9731f'); bg.addColorStop(.6, '#f59a3a'); bg.addColorStop(1, '#c2611a');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(cx, feet - U * .5);
  ctx.bezierCurveTo(cx + U * .09, feet - U * .5, cx + U * .16, feet - U * .3, cx + U * .12, feet - U * .2);
  ctx.bezierCurveTo(cx + U * .08, feet - U * .14, cx - U * .08, feet - U * .14, cx - U * .12, feet - U * .2);
  ctx.bezierCurveTo(cx - U * .16, feet - U * .3, cx - U * .09, feet - U * .5, cx, feet - U * .5); ctx.fill();
  // kafa (gölgeli beyaz küre) + şapka
  const hy = feet - U * .5 - hr * .9;
  const hg = ctx.createRadialGradient(cx - hr * .35, hy - hr * .35, hr * .1, cx, hy, hr * 1.05); hg.addColorStop(0, '#ffffff'); hg.addColorStop(.75, '#eceaf2'); hg.addColorStop(1, '#bdbccb');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.ellipse(cx, hy - hr * .55, hr * .95, hr * .55, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - hr * .2, hy - hr * .62, hr * 1.2, hr * .14);
  // ifadesiz yarı kapalı gözler
  ctx.fillStyle = '#26262e';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * hr * .33, hy + hr * .05, hr * .13, hr * .07, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(cx + s * hr * .33 - hr * .16, hy + hr * .02, hr * .32, hr * .04); }
  ctx.fillRect(cx - hr * .12, hy + hr * .42, hr * .24, hr * .04);
}
