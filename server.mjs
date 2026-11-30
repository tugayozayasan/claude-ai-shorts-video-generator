// server.mjs — AI Shorts Video Generator paneli (localhost). Bağımlılık: yalnızca puppeteer-core.
// Çalıştır:  npm start   →  http://localhost:4747
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { findClaude, runClaude, extractJson, openClaudeTerminal, isLoginError } from './lib/claude.mjs';
import { LANGS, PLATFORMS, buildTextPrompt, templateTexts, normalizeTexts } from './lib/texts.mjs';
import { sessionLive, MODEL_CHOICES, AGENT_MODELS, PRESETS, TASKS, writeAgents, routingTable, leaderInstructions, sessionUsage, addHeadlessUsage, summarize } from './lib/models.mjs';
import { findFfmpeg, notify, revealFolder } from './lib/platform.mjs';
import * as B from './lib/browser.mjs';
import * as OC from './lib/ownchrome.mjs';
import { localVideoSkills, helperSkillsPrompt, helperSkillDirs } from './lib/skills.mjs';
import { listRefs, addRef, removeRef, refsPrompt } from './lib/refs.mjs';
import { listStyles, getStyle, skillDir, previewVideo, createStyle, savePreview, deleteStyle, STYLES_DIR } from './lib/styles.mjs';
import { checks as setupChecks, install as setupInstall, testClaude, setupEvents, isRunning } from './lib/setup.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
loadDotEnv(path.join(ROOT, '.env'));
const PUB = path.join(ROOT, 'public');
const JOBS = path.resolve(ROOT, process.env.JOBS_DIR || 'jobs');
const CONFIG = path.join(ROOT, 'config.json');
const PORT = Number(process.env.PORT || 4747);
fs.mkdirSync(JOBS, { recursive: true });

function loadDotEnv(f) {
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// ---------------- ayarlar ----------------
const DEFAULTS = {
  chromeConsent: false, cta: '', houseRules: '', skillPath: '', chromeMode: 'own', claudeChrome: true, voiceSource: 'elevenlabs', voiceName: '',
  leaderModel: 'opus', planner: '', effort: 'low', agentEffort: 'low', preset: 'minimum', routing: Object.fromEntries(TASKS.filter(t => t.agent).map(t => [t.key, t.model])),
};
const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2)); };
const config = () => { const c = readJson(CONFIG, {}); return { ...DEFAULTS, ...c, routing: { ...DEFAULTS.routing, ...(c.routing || {}) } }; };
const skillOverride = () => process.env.YUMURTA_SKILL || config().skillPath || '';
const skillPath = () => skillOverride() || path.join(os.homedir(), '.claude/skills/yumurta-stili');
const jobSkill = job => skillDir(getStyle(job.style || 'yumurta-kafa', skillOverride()) || { id: 'yumurta-kafa', skill: 'yumurta-stili' }, skillOverride()) || skillPath();
writeAgents(ROOT, config().routing, config().agentEffort);

// ---------------- yardımcılar ----------------
// ilk cümle; "Hz.", "Dr." gibi kısaltmalarda (≤3 harf) bölme
const titleOf = s => (s.split('\n')[0].split(/(?<=[^\s.!?]{4,}[.!?])\s/)[0] || s).trim().slice(0, 80);
const jobDir = id => path.join(JOBS, String(id).replace(/[^\w-]/g, ''));
const slug = s => s.toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .normalize('NFKD').replace(/[^\w\s-]/g, '').trim().split(/\s+/).slice(0, 5).join('-').slice(0, 40) || 'video';

function loadJob(id) {
  const d = jobDir(id);
  const job = readJson(path.join(d, 'job.json'));
  if (!job) return null;
  job.status = readJson(path.join(d, 'status.json'), { stage: 'bekliyor', percent: 0, message: '' });
  job.texts = readJson(path.join(d, 'texts.json'));
  job.share = readJson(path.join(d, 'share.json'), { history: [], schedule: null });
  job.files = listFiles(d);
  return job;
}
function listFiles(d) {
  const videos = new Set(), covers = new Set();
  const walk = (dir, rel, depth) => {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f), r = rel ? `${rel}/${f}` : f;
      if (fs.statSync(p).isDirectory()) { if (depth < 2) walk(p, r, depth + 1); continue; }
      if (/\.(mp4|mov|webm)$/i.test(f) && !/_x0\.5|qa/i.test(f)) videos.add(r);
      else if (/^(kapak|cover)/i.test(f) && /\.(png|jpe?g|webp)$/i.test(f)) covers.add(r);
    }
  };
  walk(d, '', 0);
  const mtime = r => fs.statSync(path.join(d, r)).mtimeMs;
  return { videos: [...videos], covers: [...covers].sort((a, b) => mtime(b) - mtime(a)) };
}
const send = (res, code, b, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b));
};
const body = req => new Promise((res, rej) => {
  const chunks = []; let n = 0;
  req.on('data', c => { n += c.length; if (n > 800e6) { rej(new Error('dosya çok büyük')); req.destroy(); } chunks.push(c); });
  req.on('end', () => res(Buffer.concat(chunks)));
  req.on('error', rej);
});
const json = async req => JSON.parse((await body(req)).toString() || '{}');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.md': 'text/markdown; charset=utf-8' };

function serveFile(req, res, file) {
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, { error: 'yok' });
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const size = fs.statSync(file).size;
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
  fs.createReadStream(file).pipe(res);
}

// ---------------- model kullanımı ----------------
function jobUsage(id) {
  const d = jobDir(id);
  const u = readJson(path.join(d, 'usage.json'), { headless: {}, sessions: [] });
  const acc = JSON.parse(JSON.stringify(u.headless || {}));
  for (const s of u.sessions || []) sessionUsage(s.cwd, s.id, acc);
  return { models: summarize(acc), sessions: u.sessions || [] };
}
function allUsage() {
  const acc = {};
  for (const id of fs.readdirSync(JOBS)) {
    const u = readJson(path.join(JOBS, id, 'usage.json'));
    if (!u) continue;
    for (const [m, v] of Object.entries(u.headless || {})) {
      const a = acc[m] ||= { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, cost: 0, tasks: {} };
      for (const k of ['input', 'output', 'cacheWrite', 'cacheRead', 'cost']) a[k] += v[k] || 0;
      for (const [t, n] of Object.entries(v.tasks || {})) a.tasks[t] = (a.tasks[t] || 0) + n;
    }
    for (const s of u.sessions || []) sessionUsage(s.cwd, s.id, acc);
  }
  return summarize(acc);
}

// ---------------- Claude video istemi ----------------
function planLine(d) {
  const f = path.join(d, 'PLAN.md');
  return fs.existsSync(f) ? `\nPLAN HAZIR: ${f} (planlayıcı model yazdı: senaryo, çekim listesi, ajan brifleri, kabul ölçütleri). Senaryoyu ve kararları değiştirme; planı uygula, brifleri ajanlara aynen ver. SCRIPT.md yoksa PLAN.md'deki senaryodan oluştur.` : '';
}
const elevenKey = () => !!(process.env.ELEVENLABS_API_KEY || '').trim();
function planPrompt(job, d) {
  const style = getStyle(job.style || 'yumurta-kafa', skillOverride()), SKILL = jobSkill(job), cfg = config();
  return `Sen bir kısa video projesinin PLANLAYICISISIN. Tek görevin: ${path.join(d, 'PLAN.md')} dosyasını yazmak. Kod yazma, render alma, tarayıcı açma.
Stil: ${style?.name?.en || job.style}. Skill: ${SKILL}. Önce ${path.join(SKILL, 'SKILL.md')} oku; gerekirse yalnızca ilgili bölümleri grep ile al.
İş tanımı: ${path.join(d, 'job.json')}
Konu: ${job.topic}
Süre: ${job.duration} sn. Format: ${job.format || style?.format || '9:16'}. Diller: ${job.videoLangs.join(', ')}. Notlar: ${job.notes || '—'}
${cfg.houseRules ? `Sabit kurallar:\n${cfg.houseRules}\n` : ''}
PLAN.md içeriği (kısa ve net, toplam 1500 kelimeyi geçme):
1. Senaryo: her dil için seslendirme metni (süreye uygun kelime sayısı) + kanca + kapanış.
2. Çekim listesi: sahne no, süre, set, karakterler, kamera hareketi, ışık, SFX.
3. Ajan brifleri: sahne-kurucu, ses-iscisi, kare-kontrol (ve gerekirse arastirmaci) için ayrı ayrı, kendi başına anlaşılır brif: amaç, dosya yolları, skill'den uyulacak kurallar, çıktı, kabul ölçütü, yapılmayacaklar.
4. Kapak: en güçlü an (sahne no + saniye) ve kapak başlığı (en çok 4 kelime).
5. Riskler: bu stilde sık yapılan 3 hata ve nasıl önleneceği.

${refsPrompt(job.style || 'yumurta-kafa', d)}`;
}
function voiceLine(job, d) {
  const v = job.voice || {};
  if (v.source === 'file') return `SESLENDİRME: Kullanıcı kendi ses dosyasını yükledi: ${path.join(d, 'voice', v.name || '')}. Yeni ses ÜRETME; bu dosyayı kullan (gerekirse boşluk kes, tempo ayarla, kelime zamanlarını çıkar).`;
  if (v.source === 'elevenlabs' && v.method !== 'chrome' && elevenKey()) return `SESLENDİRME: ElevenLabs API ile üret (tarayıcı KULLANMA): anahtar ${path.join(ROOT, '.env')} içindeki ELEVENLABS_API_KEY (ekrana yazdırma). Ses: "${v.name || config().voiceName || 'kullanıcının sesi'}" — voice_id'yi /v1/voices listesinden adla bul. MP3'ü iş klasörüne kaydet.`;
  if (v.source === 'elevenlabs') return `${v.method !== 'chrome' ? '(API anahtarı yok; Chrome yoluna düşüldü.) ' : ''}SESLENDİRME: ElevenLabs'te, kullanıcının kendi Chrome'unda (Claude in Chrome) "${v.name || config().voiceName || 'kullanıcının seçtiği ses'}" sesiyle üret. Metni UTF-8 olarak yapıştır (Türkçe harfler bozulmasın), üretilen MP3'ü indir ve iş klasörüne kopyala.`;
  return 'SESLENDİRME: Skill\'in önerdiği yolu kullan; kullanıcı belirli bir ses seçmedi.';
}
function videoPrompt(job, d) {
  const cfg = config(), SKILL = jobSkill(job);
  const style = getStyle(job.style || 'yumurta-kafa', skillOverride());
  const styleName = style?.name?.en || job.style || 'yumurta-kafa';
  return `Video paneli işi: ${job.id}
İş klasörü: ${d}
İş tanımı: ${path.join(d, 'job.json')}

Görev: "${styleName}" stilinde, bu stilin skill'ini (${SKILL}) kullanarak bu işin videosunu üret. Önce skill'in SKILL.md dosyasını ve anlattığı stil belgelerini oku; skill'deki kontrol listelerindeki hataları tekrar etme. Hikâyeyi skill'in kendi düzeninde yeni bir hikâye olarak kur (ad: ${job.id}).
${style?.prompt ? `Stil notu: ${style.prompt}\n` : ''}

Konu / hikâye: ${job.topic}
${job.ref ? `Referans kaynak: ${job.ref}\n- GitHub reposu ise klonla, stil ve kurallarını analiz et; video linki ise indir, kare ve ses analizi yap (yalnızca ÇALIŞMA malzemesi: yeniden yükleme, adını anma).` : 'Referans kaynak yok: skill\'in kendi stilini kullan.'}
${voiceLine(job, d)}
Video dilleri: ${job.videoLangs.map(l => `${l} (${LANGS[l]})`).join(', ')} — her dil için ayrı seslendirme + altyazı, aynı story.js (dil başına bir mp4).
Format: ${job.format || style?.format || '9:16'} (${(job.format || style?.format) === '16:9' ? '1920x1080 yatay' : '1080x1920 dikey'}). Hedef süre: ${job.duration} sn. Ek notlar: ${job.notes || '—'}
${cfg.houseRules ? `\nKULLANICININ SABİT KURALLARI:\n${cfg.houseRules}\n` : ''}
${leaderInstructions(cfg)}

KULLANIM BÜTÇESİ (zorunlu; hedef: bir video, haftalık kotanın %3-5'i):
- Bağlam şişirme: her turda tüm konuşma yeniden okunur. Kısa tut.
- SKILL.md'yi bir kez oku. Diğer belgeleri bütün okuma; grep/sed ile yalnızca gereken bölümü al.
- Komut çıktılarını kısalt: \`2>&1 | tail -15\`. Render/ffmpeg loglarını ekrana dökme; uzun işleri arka planda çalıştır, bitmeden tekrar tekrar bakma.
- Görsel kontrol: kendin tek tek kare AÇMA. Kontak sayfaları en çok 1280 px genişlik, JPEG kalite 70. Ayrıntılı kare taramasını kare-kontrol ajanı yapar ve sana en çok 10 satır rapor verir; sen yalnızca o raporu ve gerekirse TEK bir kontak sayfasını görürsün.
- En çok 2 düzeltme turu (v1 → v2 → final). Küçük kusurlar için yeni tur açma.
- Ajanlardan raporu en çok 150 kelime iste; kod/çıktı dökümü isteme, dosya yolu iste.
- Tarayıcı ekran görüntüsü çok pahalıdır: Chrome'da screenshot yerine find / get_page_text / read_page kullan; screenshot yalnızca takılınca.
- Aynı dosyayı iki kez okuma; değiştirdiğin dosyayı doğrulamak için baştan okuma.
${planLine(d)}

${refsPrompt(job.style || 'yumurta-kafa', d)}

${helperSkillsPrompt(SKILL)}

TARAYICI: Seslendirme (ElevenLabs) ve diğer web işleri için Claude in Chrome araçlarını kullan; kullanıcının kendi Chrome'unda yeni sekme aç, oturumları zaten açık. Şifre yazma.

İLERLEME BİLDİRİMİ (panel bunu canlı gösterir) — her aşamada şu dosyayı güncelle:
${path.join(d, 'status.json')}
{"stage":"arastirma|senaryo|ses|sahne|kareler|kontrol|ses-miksi|final|bitti|hata","percent":0-100,"message":"kısa açıklama","log":["..."],"tasks":[{"task":"...","agent":"...","model":"...","at":"ISO"}]}

ÇIKTILAR:
- Senaryo: ${path.join(d, 'SCRIPT.md')} (kaynaklarla)
- Videolar: ${path.join(d, 'out')}/<dil>.mp4 (son hâli)
- QA kontak sayfası: ${path.join(d, 'out')}/qa.jpg
- En iyi 3 kapak karesi: ${path.join(d, 'out')}/kapak-kare-1.png … (yüz net, %35-60 yükseklikte)
Bitince status.json'u {"stage":"bitti","percent":100} yap. Sosyal medya metinlerini panel üretiyor; sen videoya odaklan.`;
}

// ---------------- paylaşım + zamanlayıcı ----------------
async function runShare(job, platforms, lang, auto) {
  const d = jobDir(job.id);
  const video = job.shareVideo || job.files.videos.find(v => v.endsWith(`/${lang}.mp4`)) || job.files.videos[0];
  if (!video) throw new Error('Paylaşılacak video yok.');
  const cover = job.files.covers[0] && path.join(d, job.files.covers[0]);
  const results = {};
  if (config().chromeMode !== 'panel') {
    // kullanıcının kendi Chrome'u: sekmeleri aç, ilk metni panoya kopyala, videoyu Finder'da göster
    await OC.openTabs(platforms.map(p => B.SHARE_URLS[p]));
    const first = job.texts?.texts?.[lang]?.[platforms[0]] || {};
    await OC.clip([first.title, first.description].filter(Boolean).join('\n\n') || job.topic);
    OC.revealFile(path.join(d, video));
    for (const p of platforms) results[p] = { ok: true, steps: ['sekme açıldı (kendi Chrome)', 'metin: Metinler sekmesinden kopyala', 'video Finder\'da seçili, sürükle-bırak'] };
    B.events.emit('log', `✅ ${platforms.length} sekme kendi Chrome'unda açıldı; video Finder'da seçili, ${platforms[0]} metni panoda.`);
  } else for (const p of platforms) {
    const t = job.texts?.texts?.[lang]?.[p] || {};
    results[p] = await B.sharePlatform(p, { video: path.join(d, video), cover, title: t.title, description: t.description || job.topic, auto });
  }
  const share = readJson(path.join(d, 'share.json'), { history: [], schedule: null });
  share.history.unshift({ at: new Date().toISOString(), lang, platforms, auto, results });
  writeJson(path.join(d, 'share.json'), share);
  return results;
}
setInterval(async () => {
  for (const id of fs.readdirSync(JOBS)) {
    const f = path.join(JOBS, id, 'share.json');
    const s = readJson(f);
    if (!s?.schedule || s.schedule.done || new Date(s.schedule.at) > new Date()) continue;
    s.schedule.done = true; writeJson(f, s);
    const job = loadJob(id);
    try { await runShare(job, s.schedule.platforms, s.schedule.lang, s.schedule.auto); notify(`Planlı paylaşım açıldı: ${job.title}`); }
    catch (e) { notify(`Planlı paylaşım hatası: ${e.message}`); }
  }
}, 30_000);

// ---------------- rotalar ----------------
const textJobs = new Map();   // id -> 'running' | Error

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = decodeURIComponent(url.pathname);
  const m = p.match(/^\/api\/jobs\/([\w-]+)(?:\/(\w[\w-]*))?$/);
  try {
    if (p === '/api/status') {
      const cfg = config();
      return send(res, 200, {
        claude: !!findClaude(), chrome: !!B.findChrome(), browserOpen: B.isOpen(), ffmpeg: !!findFfmpeg(),
        skill: fs.existsSync(path.join(skillPath(), 'SKILL.md')), skillPath: skillPath(), platform: process.platform,
        elevenKey: elevenKey(), config: { ...cfg }, langs: LANGS, platforms: Object.fromEntries(Object.entries(PLATFORMS).map(([k, v]) => [k, v.name])),
        models: { choices: MODEL_CHOICES, agentModels: AGENT_MODELS, presets: PRESETS, tasks: routingTable(cfg) },
      });
    }
    if (p === '/api/config' && req.method === 'POST') {
      let patch = await json(req);
      if (patch.preset && PRESETS[patch.preset]) patch = { ...PRESETS[patch.preset], preset: patch.preset };
      const c = { ...readJson(CONFIG, {}), ...patch };
      if (patch.routing) c.routing = { ...config().routing, ...patch.routing };
      writeJson(CONFIG, c); writeAgents(ROOT, config().routing, config().agentEffort);
      return send(res, 200, config());
    }
    if (p === '/api/elevenlabs/key' && req.method === 'POST') {
      const { key } = await json(req); const k = String(key || '').trim();
      if (k && !/^[\w-]{20,100}$/.test(k)) return send(res, 400, { error: 'Geçersiz anahtar biçimi' });
      const ef = path.join(ROOT, '.env'); let txt = fs.existsSync(ef) ? fs.readFileSync(ef, 'utf8') : '';
      txt = txt.split('\n').filter(l => !/^\s*ELEVENLABS_API_KEY\s*=/.test(l)).join('\n').replace(/\n*$/, '\n');
      if (k) txt += `ELEVENLABS_API_KEY=${k}\n`;
      fs.writeFileSync(ef, txt, { mode: 0o600 }); process.env.ELEVENLABS_API_KEY = k;
      return send(res, 200, { elevenKey: !!k });
    }
    if (p === '/api/claude/login' && req.method === 'POST') {
      const r = await openClaudeTerminal({ cwd: ROOT, promptFile: null, title: 'Claude Code — giriş' });
      return send(res, 200, r);
    }
    if (p === '/api/shutdown' && req.method === 'POST') { send(res, 200, { ok: true }); setTimeout(() => process.exit(0), 100); return; }
    // ---- styles ----
    if (p === '/api/styles' && req.method === 'GET') return send(res, 200, listStyles(skillOverride()));
    if (p === '/api/skills' && req.method === 'GET') return send(res, 200, localVideoSkills());
    if (p === '/api/refs' && req.method === 'GET') return send(res, 200, listRefs(url.searchParams.get('style') || '').map(({ sheet, ...r }) => r));
    if (p === '/api/refs/img' && req.method === 'GET') {
      const r = listRefs(url.searchParams.get('style') || '').find(x => x.id === url.searchParams.get('id'));
      if (!r || !fs.existsSync(r.sheet)) return send(res, 404, { error: 'yok' });
      res.writeHead(200, { 'content-type': 'image/jpeg' }); return fs.createReadStream(r.sheet).pipe(res);
    }
    if (p === '/api/refs' && req.method === 'POST') {
      const style = url.searchParams.get('style') || 'yumurta-kafa', name = path.basename(url.searchParams.get('name') || 'video.mp4');
      const tmp = path.join(os.tmpdir(), `vp-ref-${Date.now()}${path.extname(name).replace(/[^.\w]/g, '') || '.mp4'}`);
      fs.writeFileSync(tmp, await body(req));
      try { return send(res, 200, await addRef(style, tmp, name.replace(/\.[^.]+$/, ''))); } catch (e) { return send(res, 400, { error: e.message }); } finally { fs.rmSync(tmp, { force: true }); }
    }
    if (p === '/api/refs' && req.method === 'DELETE') { removeRef(url.searchParams.get('style') || 'yumurta-kafa', url.searchParams.get('id') || ''); return send(res, 200, { ok: true }); }
    if (p === '/api/styles' && req.method === 'POST') { const b = await json(req); if (!String(b.name || '').trim()) return send(res, 400, { error: 'Name required' }); return send(res, 201, createStyle(b)); }
    const sm = p.match(/^\/api\/styles\/([\w-]+)(?:\/(\w+))?$/);
    if (sm) {
      const st = getStyle(sm[1], skillOverride());
      if (!st) return send(res, 404, { error: 'no style' });
      if (sm[2] === 'poster') return st.hasImage ? serveFile(req, res, path.join(STYLES_DIR, st.id, st.preview.image)) : send(res, 404, {});
      if (sm[2] === 'video') { const v = previewVideo(st, skillOverride()); return v ? serveFile(req, res, v) : send(res, 404, {}); }
      if (sm[2] === 'upload' && req.method === 'POST') { savePreview(st.id, url.searchParams.get('kind'), url.searchParams.get('name') || '', await body(req)); return send(res, 200, getStyle(st.id, skillOverride())); }
      if (!sm[2] && req.method === 'DELETE') { deleteStyle(st.id); return send(res, 200, { ok: true }); }
      return send(res, 200, st);
    }
    // ---- setup ----
    if (p === '/api/setup' && req.method === 'GET') {
      const items = setupChecks(skillOverride()).map(c => ({ ...c, running: isRunning(c.id) }));
      return send(res, 200, { items, platform: process.platform, ready: items.filter(i => i.required).every(i => i.ok) });
    }
    if (p === '/api/setup/test' && req.method === 'POST') return send(res, 200, await testClaude());
    if (p === '/api/setup/install' && req.method === 'POST') { const { id } = await json(req); return send(res, 200, await setupInstall(id, skillOverride())); }
    if (p === '/api/setup/install-all' && req.method === 'POST') {
      const todo = setupChecks(skillOverride()).filter(c => !c.ok && c.install?.mode === 'auto');
      (async () => { for (const c of todo) { await new Promise(r => { const on = e => { if (e.id === c.id && e.done) { setupEvents.off('setup', on); r(); } }; setupEvents.on('setup', on); setupInstall(c.id, skillOverride()).then(x => { if (!x.started) { setupEvents.off('setup', on); r(); } }); }); } })();
      return send(res, 202, { queued: todo.map(c => c.id) });
    }
    if (p === '/api/usage') return send(res, 200, { models: allUsage(), routing: routingTable(config()) });
    if (p === '/api/live') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      const onF = f => res.write(`event: frame\ndata: ${f}\n\n`);
      const onL = l => res.write(`event: log\ndata: ${JSON.stringify(l)}\n\n`);
      const onS = e => res.write(`event: setup\ndata: ${JSON.stringify(e)}\n\n`);
      B.events.on('frame', onF); B.events.on('log', onL); setupEvents.on('setup', onS);
      const ping = setInterval(() => res.write(': ping\n\n'), 15000);
      req.on('close', () => { B.events.off('frame', onF); B.events.off('log', onL); setupEvents.off('setup', onS); clearInterval(ping); });
      return;
    }
    if (p === '/api/browser' && req.method === 'POST') {
      const { action, url: u } = await json(req);
      if (config().chromeMode !== 'panel') {
        if (action === 'open' || action === 'goto') await OC.openTabs(u && /^https:\/\//.test(u) ? u : 'https://chatgpt.com/');
        return send(res, 200, { browserOpen: false, own: true });
      }
      if (!config().chromeConsent) return send(res, 403, { error: 'Chrome erişim izni verilmedi.' });
      if (action === 'open') await B.ensureBrowser();
      if (action === 'close') await B.closeBrowser();
      if (action === 'goto' && /^https:\/\//.test(u)) await B.openUrl(u);
      return send(res, 200, { browserOpen: B.isOpen() });
    }
    if (p === '/api/jobs' && req.method === 'GET') {
      const list = fs.readdirSync(JOBS).map(loadJob).filter(Boolean)
        .map(j => ({ id: j.id, title: j.title, createdAt: j.createdAt, stage: j.status.stage, percent: j.status.percent, hasTexts: !!j.texts, videos: j.files.videos.length }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, list);
    }
    if (p === '/api/jobs' && req.method === 'POST') {
      const inp = await json(req);
      const topic = String(inp.topic || '').trim();
      if (topic.length < 3) return send(res, 400, { error: 'Hikâye / konu zorunlu.' });
      const pick = (arr, dict, def) => { const v = (arr || []).filter(x => dict[x]); return v.length ? v : def; };
      const id = `${new Date().toISOString().slice(0, 10)}-${slug(topic)}-${crypto.randomBytes(2).toString('hex')}`;
      const job = {
        id, title: titleOf(topic), topic, ref: String(inp.ref || '').trim(), notes: String(inp.notes || '').trim(),
        cta: String(inp.cta ?? config().cta ?? '').trim(),
        platforms: pick(inp.platforms, PLATFORMS, ['youtube', 'instagram', 'tiktok']),
        langs: pick(inp.langs, LANGS, ['en']), videoLangs: pick(inp.videoLangs, LANGS, ['en']),
        duration: Math.min(65, Math.max(30, Number(inp.duration) || 45)), createdAt: new Date().toISOString(),
        style: getStyle(String(inp.style || ''), skillOverride()) ? String(inp.style) : 'yumurta-kafa',
        format: (getStyle(String(inp.style || ''), skillOverride()) || {}).format || '9:16',
        voice: { source: ['elevenlabs', 'file', 'auto'].includes(inp.voice?.source) ? inp.voice.source : 'auto', name: String(inp.voice?.name || '').slice(0, 80), method: inp.voice?.method === 'chrome' ? 'chrome' : 'api' },
      };
      writeJson(path.join(jobDir(id), 'job.json'), job);
      fs.mkdirSync(path.join(jobDir(id), 'out'), { recursive: true });
      return send(res, 201, loadJob(id));
    }
    if (m) {
      const [, id, act] = m; const d = jobDir(id);
      const job = loadJob(id);
      if (!job) return send(res, 404, { error: 'iş yok' });
      if (!act && req.method === 'GET') {
        const tr = textJobs.get(id);
        const u = readJson(path.join(d, 'usage.json'), { sessions: [] });
        const sess = (u.sessions || []).slice(-1)[0];
        const live = sess ? { ...sessionLive(sess.cwd, sess.id), startedAt: sess.at, now: Date.now() } : null;
        return send(res, 200, { ...job, live, textRun: tr instanceof Error ? { error: tr.message, login: !!tr.login } : tr || null });
      }
      if (!act && req.method === 'DELETE') { fs.rmSync(d, { recursive: true, force: true }); return send(res, 200, { ok: true }); }
      if (!act && req.method === 'PATCH') {
        const patch = await json(req);
        const base = readJson(path.join(d, 'job.json'));
        for (const k of ['topic', 'ref', 'notes', 'cta', 'platforms', 'langs', 'videoLangs', 'duration', 'shareVideo', 'style', 'voice']) if (k in patch) base[k] = patch[k];
        writeJson(path.join(d, 'job.json'), base); return send(res, 200, loadJob(id));
      }
      if (act === 'usage') return send(res, 200, jobUsage(id));
      // açıklama + hashtag üretimi (routing.seo modeliyle)
      if (act === 'texts' && req.method === 'POST') {
        const { mode } = await json(req);
        if (mode === 'template' || !findClaude()) {
          writeJson(path.join(d, 'texts.json'), normalizeTexts(templateTexts(job, getStyle(job.style || 'yumurta-kafa', skillOverride())), job));
          return send(res, 200, loadJob(id));
        }
        if (textJobs.get(id) === 'running') return send(res, 202, { running: true });
        textJobs.set(id, 'running');
        const model = config().routing.seo || 'sonnet';
        runClaude(buildTextPrompt(job, getStyle(job.style || 'yumurta-kafa', skillOverride())), { cwd: d, model, fallback: 'sonnet' })
          .then(out => {
            writeJson(path.join(d, 'texts.json'), { ...normalizeTexts(extractJson(String(out.result)), job), model });
            const u = readJson(path.join(d, 'usage.json'), { headless: {}, sessions: [] });
            addHeadlessUsage(u.headless, out, 'SEO metinleri + hashtag'); writeJson(path.join(d, 'usage.json'), u);
            textJobs.delete(id);
          })
          .catch(e => { if (isLoginError(e.message)) e.login = true; textJobs.set(id, e); if (!fs.existsSync(path.join(d, 'texts.json'))) writeJson(path.join(d, 'texts.json'), normalizeTexts(templateTexts(job, getStyle(job.style || 'yumurta-kafa', skillOverride())), job)); });
        return send(res, 202, { running: true });
      }
      if (act === 'texts' && req.method === 'PUT') { writeJson(path.join(d, 'texts.json'), await json(req)); return send(res, 200, { ok: true }); }
      // video üretimi: lider modelle Claude Code'u terminalde başlat
      if (act === 'video' && req.method === 'POST') {
        const cfg = config();
        const prompt = videoPrompt(job, d);
        const pf = path.join(d, 'claude-istem.txt'); fs.writeFileSync(pf, prompt);
        const sessionId = crypto.randomUUID();
        const u = readJson(path.join(d, 'usage.json'), { headless: {}, sessions: [] });
        u.sessions.push({ id: sessionId, cwd: ROOT, leader: cfg.leaderModel, at: new Date().toISOString() }); writeJson(path.join(d, 'usage.json'), u);
        writeJson(path.join(d, 'status.json'), { stage: 'basladi', percent: 2, message: `Claude Code başlatıldı (lider: ${cfg.leaderModel}).`, log: [], tasks: [] });
        const { launch } = await json(req);
        if (cfg.planner && !fs.existsSync(path.join(d, 'PLAN.md')) && launch !== false) {
          writeJson(path.join(d, 'status.json'), { stage: 'senaryo', percent: 3, message: `Planlayıcı (${cfg.planner}) senaryo ve brifleri yazıyor; ardından ${cfg.leaderModel} uygular.`, log: [], tasks: [{ task: 'Plan + senaryo + brifler', agent: 'planlayici', model: cfg.planner, at: new Date().toISOString() }] });
          runClaude(planPrompt(job, d), { cwd: d, model: cfg.planner, fallback: 'sonnet', tools: 'Read,Glob,Grep,Write', addDirs: [jobSkill(job), d], effort: 'high', timeoutMs: 20 * 60_000 })
            .then(async out => {
              const uu = readJson(path.join(d, 'usage.json'), { headless: {}, sessions: [] });
              addHeadlessUsage(uu.headless, out, 'planlayici: plan + senaryo'); writeJson(path.join(d, 'usage.json'), uu);
              if (!fs.existsSync(path.join(d, 'PLAN.md'))) fs.writeFileSync(path.join(d, 'PLAN.md'), String(out.result || ''));
              const p2 = videoPrompt(job, d); fs.writeFileSync(pf, p2);
              await openClaudeTerminal({ cwd: ROOT, model: cfg.leaderModel, effort: cfg.effort, addDirs: [jobSkill(job), d, ...helperSkillDirs(jobSkill(job))], sessionId, promptFile: pf, chrome: cfg.claudeChrome !== false, title: `Video: ${job.title}` });
            })
            .catch(e => writeJson(path.join(d, 'status.json'), { stage: 'hata', percent: 0, message: `Planlayıcı hatası: ${e.message.slice(0, 300)}`, log: [], tasks: [] }));
          return send(res, 200, { prompt, planning: true });
        }
        const run = { cwd: ROOT, model: cfg.leaderModel, effort: cfg.effort, addDirs: [jobSkill(job), d, ...helperSkillDirs(jobSkill(job))], sessionId, promptFile: pf, chrome: cfg.claudeChrome !== false };
        if (launch === false) return send(res, 200, { prompt, ...run });   // konsol modu: CLI kendi terminalinde çalıştırır
        const r = await openClaudeTerminal({ ...run, title: `Video: ${job.title}` });
        return send(res, 200, { prompt, ...r });
      }
      if (act === 'prompt') return send(res, 200, { prompt: videoPrompt(job, d) });
      if (act === 'status' && req.method === 'POST') { writeJson(path.join(d, 'status.json'), await json(req)); return send(res, 200, { ok: true }); }
      if (act === 'upload' && req.method === 'POST') {
        const name = path.basename(url.searchParams.get('name') || 'video.mp4').replace(/[^\w.\-]/g, '_');
        const kind = url.searchParams.get('kind');
        if (kind === 'voice') { const vd = path.join(d, 'voice'); fs.mkdirSync(vd, { recursive: true }); const vf = path.join(vd, 'kullanici-sesi' + (path.extname(name) || '.mp3')); fs.writeFileSync(vf, await body(req)); const jj = readJson(path.join(d, 'job.json')); jj.voice = { source: 'file', name: path.basename(vf) }; writeJson(path.join(d, 'job.json'), jj); return send(res, 200, loadJob(id)); }
        const target = kind === 'cover' ? path.join(d, `kapak-yuklenen-${Date.now()}${path.extname(name) || '.png'}`) : path.join(d, 'out', name);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, await body(req));
        return send(res, 200, loadJob(id));
      }
      if (act === 'cover' && req.method === 'POST') {
        const { dataUrl, name } = await json(req);
        fs.writeFileSync(path.join(d, `${(name || 'kapak-panel').replace(/[^\w-]/g, '')}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
        return send(res, 200, loadJob(id));
      }
      if (act === 'frame' && req.method === 'POST') {
        const { video, t } = await json(req);
        const ff = findFfmpeg(); if (!ff) return send(res, 400, { error: 'ffmpeg bulunamadı (.env içinde FFMPEG).' });
        const src = path.normalize(path.join(d, video)); if (!src.startsWith(d)) return send(res, 403, { error: 'yasak' });
        const out = path.join(d, `kapak-kare-${Math.round(t * 10)}.png`);
        await new Promise((ok, no) => execFile(ff, ['-y', '-loglevel', 'error', '-ss', String(t), '-i', src, '-frames:v', '1', out], e => e ? no(e) : ok()));
        return send(res, 200, loadJob(id));
      }
      if (act === 'frames' && req.method === 'POST') {
        const ff = findFfmpeg(); const v = job.files.videos[0];
        if (!ff || !v) return send(res, 400, { error: !ff ? 'ffmpeg bulunamadı' : 'Henüz video yok' });
        const src = path.join(d, v), fd = path.join(d, 'frames'); fs.mkdirSync(fd, { recursive: true });
        const dur = await new Promise(ok => execFile(ff, ['-i', src], (e, so, se) => { const m = String(se).match(/Duration: (\d+):(\d+):([\d.]+)/); ok(m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : 10); }));
        const out = [];
        for (let i = 0; i < 10; i++) {
          const ts = +(dur * (i + .5) / 10).toFixed(2), f = path.join(fd, `kare-${String(i).padStart(2, '0')}.jpg`);
          await new Promise(ok => execFile(ff, ['-y', '-loglevel', 'error', '-ss', String(ts), '-i', src, '-frames:v', '1', '-q:v', '3', f], () => ok()));
          if (fs.existsSync(f)) out.push({ t: ts, file: `frames/${path.basename(f)}` });
        }
        return send(res, 200, { frames: out });
      }
      if (act === 'chatgpt' && req.method === 'POST') {
        const { prompt } = await json(req);
        if (config().chromeMode !== 'panel') {
          await OC.clip(prompt);
          await OC.openTabs('https://chatgpt.com/');
          B.events.emit('log', "ChatGPT kendi Chrome'unda açıldı; istem panoda (⌘V). Üretilen görseli indir; panel İndirilenler'den kendisi alacak.");
          OC.watchDownloads(path.join(d, `kapak-chatgpt-${Date.now()}.png`), { onLog: m => B.events.emit('log', m) })
            .then(f => B.events.emit('log', `✅ ChatGPT kapağı alındı: ${path.basename(f)}`))
            .catch(e => B.events.emit('log', `⚠️ ChatGPT: ${e.message}`));
          return send(res, 202, { started: true, own: true });
        }
        if (!config().chromeConsent) return send(res, 403, { error: 'Chrome erişim izni verilmedi.' });
        B.chatgptImage(prompt, path.join(d, `kapak-chatgpt-${Date.now()}.png`))
          .then(f => B.events.emit('log', `✅ ChatGPT kapağı hazır: ${path.basename(f)}`))
          .catch(e => B.events.emit('log', `⚠️ ChatGPT: ${e.message}`));
        return send(res, 202, { started: true });
      }
      if (act === 'share' && req.method === 'POST') {
        if (config().chromeMode === 'panel' && !config().chromeConsent) return send(res, 403, { error: 'Chrome erişim izni verilmedi.' });
        const { platforms, lang, auto, mode, at } = await json(req);
        if (mode === 'schedule') {
          const share = readJson(path.join(d, 'share.json'), { history: [], schedule: null });
          share.schedule = { at, platforms, lang, auto, done: false };
          writeJson(path.join(d, 'share.json'), share);
          return send(res, 200, loadJob(id));
        }
        runShare(job, platforms, lang, auto).catch(e => B.events.emit('log', `⚠️ Paylaşım: ${e.message}`));
        return send(res, 202, { started: true });
      }
      if (act === 'unschedule' && req.method === 'POST') {
        const share = readJson(path.join(d, 'share.json'), { history: [] }); share.schedule = null;
        writeJson(path.join(d, 'share.json'), share); return send(res, 200, loadJob(id));
      }
      if (act === 'reveal') { revealFolder(d); return send(res, 200, { ok: true }); }
      return send(res, 404, { error: 'bilinmeyen işlem' });
    }
    if (p.startsWith('/files/')) {
      const f = path.normalize(path.join(JOBS, p.slice(7)));
      if (!f.startsWith(JOBS + path.sep)) return send(res, 403, { error: 'yasak' });
      return serveFile(req, res, f);
    }
    const f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p));
    if (!f.startsWith(PUB)) return send(res, 403, { error: 'yasak' });
    return serveFile(req, res, f);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  if (findClaude()) testClaude().catch(() => {});   // Kurulum sayfası açılışta 'bilinmiyor' göstermesin
  console.log(`\n  AI Shorts Video Generator  →  http://localhost:${PORT}`);
  console.log(`  Claude : ${findClaude() || 'BULUNAMADI (CLAUDE_BIN)'}`);
  console.log(`  Chrome : ${B.findChrome() || 'BULUNAMADI (CHROME_PATH)'}`);
  console.log(`  ffmpeg : ${findFfmpeg() || 'BULUNAMADI (FFMPEG)'}`);
  console.log(`  Skill  : ${skillPath()}${fs.existsSync(path.join(skillPath(), 'SKILL.md')) ? '' : '  (YOK → npm run setup)'}\n`);
});
