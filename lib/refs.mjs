// refs.mjs — "Beğendiğim videolar": kullanıcının iyi bulduğu videolardan kontak sayfası + ölçüm.
// Yeni videolar bu ölçülere göre denetlenir (parlaklık, doygunluk, karanlık kare oranı) ve
// lider/ajanlar kontak sayfalarını görsel hedef olarak kullanır. Dosyalar refs/<stil>/ altında, git'e gitmez.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findFfmpeg } from './platform.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REFS_DIR = path.join(ROOT, 'refs');
const DARK = 60;   // ortalama parlaklığı (Y, 0-255) bunun altındaki kare "karanlık"

const run = (args, opts = {}) => new Promise((ok, no) => execFile(findFfmpeg(), args, { maxBuffer: 64 << 20, ...opts }, (e, so, se) => e ? no(new Error(String(se).split('\n').filter(Boolean).pop() || e.message)) : ok({ so: String(so), se: String(se) })));

export async function duration(file) {
  const se = await new Promise(ok => execFile(findFfmpeg(), ['-i', file], (e, so, err) => ok(String(err))));
  const m = se.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : 0;
}

/** Saniyede 2 kare ölçer: ortalama parlaklık, doygunluk, karanlık kare oranı ve karanlık aralıklar. */
export async function measure(file) {
  const { so } = await run(['-v', 'error', '-i', file, '-vf', 'fps=2,scale=108:192,signalstats,metadata=print:file=-', '-f', 'null', '-']);
  const fr = []; let cur = null;
  for (const l of so.split('\n')) {
    const t = l.match(/pts_time:([\d.]+)/); if (t) { cur = { t: +t[1] }; fr.push(cur); continue; }
    const y = l.match(/YAVG=([\d.]+)/); if (y && cur) cur.y = +y[1];
    const s = l.match(/SATAVG=([\d.]+)/); if (s && cur) cur.s = +s[1];
  }
  const ok = fr.filter(f => f.y != null);
  if (!ok.length) throw new Error('Ölçülecek kare yok');
  const avg = k => ok.reduce((a, f) => a + f[k], 0) / ok.length;
  const dark = ok.filter(f => f.y < DARK);
  const spans = [];
  for (const f of dark) { const l = spans.at(-1); if (l && f.t - l[1] <= 0.6) l[1] = f.t; else spans.push([f.t, f.t]); }
  return { luma: Math.round(avg('y')), sat: Math.round(avg('s')), darkPct: Math.round(100 * dark.length / ok.length), darkSpans: spans.map(([a, b]) => `${a.toFixed(1)}-${(b + 0.5).toFixed(1)} sn`) };
}

/** 12 karelik kontak sayfası (6x2, 1200 px genişlik). */
export async function contactSheet(file, out) {
  const dur = await duration(file) || 40;
  await run(['-v', 'error', '-y', '-i', file, '-vf', `fps=12/${dur.toFixed(2)},scale=200:-1,tile=6x2`, '-frames:v', '1', '-q:v', '4', out]);
  return out;
}

const slug = s => String(s).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';

export async function addRef(style, file, name) {
  const dir = path.join(REFS_DIR, slug(style)); fs.mkdirSync(dir, { recursive: true });
  const id = slug(name || path.basename(file));
  const m = await measure(file);
  await contactSheet(file, path.join(dir, `${id}.jpg`));
  const rec = { id, style, name: name || path.basename(file), ...m, duration: Math.round(await duration(file) * 10) / 10, at: new Date().toISOString() };
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(rec, null, 2));
  return rec;
}

export function listRefs(style) {
  const dirs = style ? [path.join(REFS_DIR, slug(style))] : (fs.existsSync(REFS_DIR) ? fs.readdirSync(REFS_DIR).map(d => path.join(REFS_DIR, d)) : []);
  const out = [];
  for (const d of dirs) for (const f of fs.existsSync(d) ? fs.readdirSync(d) : []) {
    if (!f.endsWith('.json')) continue;
    try { out.push({ ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), sheet: path.join(d, f.replace(/\.json$/, '.jpg')) }); } catch {}
  }
  return out;
}

export function removeRef(style, id) {
  for (const ext of ['.json', '.jpg']) fs.rmSync(path.join(REFS_DIR, slug(style), slug(id) + ext), { force: true });
}

/** Hedefler: referansların en düşüğünün biraz altı. Referans yoksa stil için genel taban. */
export function targets(style) {
  const r = listRefs(style);
  if (!r.length) return { luma: 90, sat: 20, darkPct: 5, fromRefs: 0 };
  const min = k => Math.min(...r.map(x => x[k]));
  return { luma: Math.round(min('luma') * 0.9), sat: Math.round(min('sat') * 0.85), darkPct: Math.max(3, Math.max(...r.map(x => x.darkPct)) + 2), fromRefs: r.length };
}

export async function check(file, style) {
  const m = await measure(file), t = targets(style);
  const fails = [];
  if (m.luma < t.luma) fails.push(`parlaklık ${m.luma} < ${t.luma}`);
  if (m.sat < t.sat) fails.push(`doygunluk ${m.sat} < ${t.sat}`);
  if (m.darkPct > t.darkPct) fails.push(`karanlık kare %${m.darkPct} > %${t.darkPct} (${m.darkSpans.slice(0, 6).join(', ')})`);
  return { pass: !fails.length, ...m, targets: t, fails };
}

/** Lider istemi için blok. */
export function refsPrompt(style, jobDir) {
  const r = listRefs(style), t = targets(style);
  const cmd = `node ${path.join(ROOT, 'scripts', 'kalite.mjs')} ${path.join(jobDir, 'out', '<dil>.mp4')} --style ${style}`;
  return `GÖRSEL KALİTE HEDEFİ (zorunlu):
${r.length ? `Kullanıcının BEĞENDİĞİ videoların kontak sayfaları (hedef görünüm budur; planlamadan önce bak, sahne-kurucu ve kare-kontrol brifine de bu yolları ver):
${r.map(x => `- ${x.sheet}  (parlaklık ${x.luma}, doygunluk ${x.sat})`).join('\n')}` : 'Beğenilen video referansı yok; skill\'in örnek videolarını hedef al.'}
Kompozisyon kuralları (referanslardan):
- Planların en az %60'ı orta/geniş plan: karakterin tüm gövdesi + set + gökyüzü/ufuk görünür. Yakın plan en çok %25 ve arkası boş/koyu düz zemin olamaz.
- Varsayılan ışık: dış mekân, altın saat ya da alacakaranlık; renkli gökyüzü, görünür güneş/ışık kaynağı, uzun gölgeler, doygun sıcak-soğuk karşıtlığı.
- Gece ve iç mekân sahneleri de AYDINLIK kalır: güçlü sıcak kaynak (meşale, kandil, ateş) + renkli (mor/lacivert) dolgu; kare asla koyu boşluk değil.
- Her karede bir karakter ya da hikâye nesnesi okunur; boş duvar/boş zemin karesi yok. Sahnelerde birden çok karakter ve set ayrıntısı (çini, bayrak, çadır, palmiye, sur) olsun.
ÖLÇÜM KAPISI: Her render'dan sonra ajan şu komutu çalıştırır: ${cmd}
Hedef: parlaklık ≥ ${t.luma}, doygunluk ≥ ${t.sat}, karanlık kare ≤ %${t.darkPct}. "GEÇTİ" yazmadan video bitti sayılmaz; "KALDI" ise verilen saniyelerdeki planları aydınlat/doygunlaştır.
SON ONAY (lider, kendin): out/qa.jpg ile referans kontak sayfalarından birini yan yana gör; aynı kalite ve hissi vermiyorsa bitirme.`;
}
