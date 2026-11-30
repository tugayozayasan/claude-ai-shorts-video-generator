// cover.js — Panelde kapak çizimi. Yumurta kafa stilinin ölçülmüş kuralları (STIL_KITABI / analiz/karakter.md):
// baş genişliği > yüksekliği, sivri tepe, dolgun çene; alt çizgi üsttekinin ~3 katı kalın; gözler bir kapak çizgisinden
// sarkan koyu diskin alt yarısı, 0.28 baş genişliği aralıklı; gölge lavanta hilal; saf siyah yok, karakter mürekkebi #2a1a2c,
// dünya mürekkebi #0b0a0c ince; görünür tek sıcak ışık kaynağı + soğuk lacivert/mor dolgu.

const PLUM = '#2a1a2c', INK = '#0b0a0c';

export function drawCover(ctx, W, H, o = {}) {
  const { text = '', bg = null, accent = '#ffb347', brand = true, lang = 'tr' } = o;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (bg) drawImageCover(ctx, bg, W, H); else drawScene(ctx, W, H, accent);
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
