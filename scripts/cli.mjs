#!/usr/bin/env node
// cli.mjs — Paneli arayüzsüz, konsoldan kullan. Sunucu kapalıysa kendisi başlatır.
//   npm run cli -- yardim
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findClaude, cleanEnv } from '../lib/claude.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/); if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const BASE = `http://127.0.0.1:${process.env.PORT || 4747}`;
const tty = process.stdout.isTTY;
const c = (n, s) => tty ? `\x1b[${n}m${s}\x1b[0m` : s;
const bold = s => c(1, s), dim = s => c(2, s), green = s => c(32, s), red = s => c(31, s), violet = s => c(35, s), cyan = s => c(36, s);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- argümanlar ----------
const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('-') ? argv.shift() : 'yardim';
const flags = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); flags[k] = v ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true); }
  else pos.push(a);
}
const list = v => (typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : undefined);

// ---------- sunucu ----------
let child = null;
async function ensureServer() {
  try { await fetch(BASE + '/api/status'); return; } catch {}
  process.stderr.write(dim(`• panel sunucusu arka planda başlatılıyor (${BASE.replace('127.0.0.1', 'localhost')}; durdurmak: npm run cli -- dur)\n`));
  child = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { cwd: ROOT, stdio: 'ignore', env: process.env, detached: true });
  child.unref();
  for (let i = 0; i < 40; i++) { await sleep(250); try { await fetch(BASE + '/api/status'); return; } catch {} }
  throw new Error('Sunucu başlatılamadı. `npm start` ile deneyin.');
}
async function api(p, opt = {}) {
  const r = await fetch(BASE + p, { ...opt, headers: { 'Content-Type': 'application/json' }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && r.status !== 202) throw new Error(j.error || r.statusText);
  return j;
}
const needId = () => { const id = pos[0] || flags.id; if (!id) throw new Error('İş kimliği gerekli. `liste` ile görebilirsin.'); return id; };
const bar = p => { const n = Math.round((p || 0) / 5); return violet('█'.repeat(n)) + dim('░'.repeat(20 - n)) + ` ${p || 0}%`; };

// ---------- komutlar ----------
const HELP = `
${bold('🥚 Yumurta Kafa Video Paneli — konsol modu')}

${bold('Kullanım')}   npm run cli -- <komut> [seçenekler]     ${dim('(ya da: npx yumurta-panel <komut>)')}

${bold('Komutlar')}
  ${cyan('yeni')} "<hikâye/konu>"            Yeni iş aç (metinleri de üretmeye başlar)
      --ref <url>                   Referans video ya da GitHub reposu (opsiyonel)
      --diller tr,en                Açıklama dilleri          (varsayılan: tr)
      --video-dilleri tr            Seslendirme dilleri       (varsayılan: tr)
      --platformlar youtube,instagram,tiktok,facebook,x,linkedin
      --sure 45                     30-65 sn
      --notlar "<metin>"   --cta "<link>"   --sablon (Claude yerine hızlı şablon)
  ${cyan('liste')}                          Tüm işler
  ${cyan('durum')} <id> [--izle]            İlerleme; --izle ile canlı takip
  ${cyan('metinler')} <id> [--sablon] [--dil tr] [--json]
                                    Açıklama + hashtag üret / yazdır
  ${cyan('video')} <id> [--burada]          Videoyu Claude ile üret. --burada: bu terminalde çalışır
  ${cyan('kapak')} <id> --chatgpt ["istem"] ChatGPT ile kapak (panel Chrome'u, izin gerekir)
  ${cyan('paylas')} <id> --platformlar youtube,x [--dil tr] [--zaman 2026-12-01T20:00] [--otomatik]
  ${cyan('modeller')} [--profil ekonomik|dengeli|kalite] [--lider opus]
                                    Lider model ve görev dağılımı
  ${cyan('kullanim')} [<id>]                Hangi model yüzde kaç, hangi işi yaptı
  ${cyan('arayuz')}                         Arayüzü tarayıcıda aç
  ${cyan('dur')}                            Arka plandaki panel sunucusunu durdur

${bold('Örnek')}
  npm run cli -- yeni "Hz. Yunus ve balık" --diller tr,en,ar --platformlar youtube,tiktok
  npm run cli -- video 2026-11-30-hz-yunus-ve-balik-1a2b --burada
`;

async function run() {
  if (['yardim', 'help', '-h', '--help'].includes(cmd)) return console.log(HELP);
  if (cmd === 'dur' || cmd === 'stop') { await api('/api/shutdown', { method: 'POST', body: {} }).catch(() => {}); return console.log(green('✓ panel sunucusu durduruldu.')); }
  await ensureServer();
  const st = await api('/api/status');

  switch (cmd) {
    case 'yeni': case 'new': {
      const topic = pos.join(' ').trim();
      if (topic.length < 3) throw new Error('Hikâye / konu zorunlu:  npm run cli -- yeni "konu"');
      const job = await api('/api/jobs', { method: 'POST', body: {
        topic, ref: flags.ref, langs: list(flags.diller || flags.langs), videoLangs: list(flags['video-dilleri'] || flags['video-langs']),
        platforms: list(flags.platformlar || flags.platforms), duration: flags.sure || flags.duration, notes: flags.notlar || flags.notes, cta: flags.cta } });
      console.log(green('✓ iş oluşturuldu: ') + bold(job.id));
      console.log(dim(`  diller: ${job.langs.join(', ')} · video: ${job.videoLangs.join(', ')} · platformlar: ${job.platforms.join(', ')} · ${job.duration} sn`));
      await api(`/api/jobs/${job.id}/texts`, { method: 'POST', body: { mode: flags.sablon || !st.claude ? 'template' : 'claude' } });
      console.log(dim(`  metinler üretiliyor… sonraki adım:  npm run cli -- metinler ${job.id}`));
      console.log(dim(`  video için:                        npm run cli -- video ${job.id} --burada`));
      break;
    }
    case 'liste': case 'list': {
      const jobs = await api('/api/jobs');
      if (!jobs.length) return console.log(dim('Henüz iş yok.  npm run cli -- yeni "konu"'));
      for (const j of jobs) console.log(`${bar(j.percent)}  ${bold(j.title)}\n  ${dim(j.id + ' · ' + j.stage + (j.videos ? ` · ${j.videos} video` : ''))}`);
      break;
    }
    case 'durum': case 'status': {
      const id = needId();
      do {
        const j = await api('/api/jobs/' + id);
        if (flags.izle && tty) process.stdout.write('\x1b[2J\x1b[H');
        console.log(bold(j.title));
        console.log(`${bar(j.status.percent)}  ${j.status.stage}  ${dim(j.status.message || '')}`);
        if (j.status.log?.length) console.log(dim(j.status.log.slice(-8).join('\n')));
        for (const v of j.files.videos) console.log(green('🎬 ') + path.join(ROOT, 'jobs', id, v));
        for (const k of j.files.covers) console.log(green('🖼  ') + path.join(ROOT, 'jobs', id, k));
        if (!flags.izle || j.status.stage === 'bitti' || j.status.stage === 'hata') break;
        await sleep(3000);
      } while (true);
      break;
    }
    case 'metinler': case 'texts': {
      const id = needId();
      let j = await api('/api/jobs/' + id);
      if (flags.sablon || flags.yeniden || !j.texts) {
        await api(`/api/jobs/${id}/texts`, { method: 'POST', body: { mode: flags.sablon || !st.claude ? 'template' : 'claude' } });
      }
      process.stderr.write(dim('• bekleniyor'));
      for (let i = 0; i < 400; i++) { j = await api('/api/jobs/' + id); if (j.textRun !== 'running' && j.texts) break; if (j.textRun?.error) break; process.stderr.write(dim('.')); await sleep(2000); }
      process.stderr.write('\n');
      if (j.textRun?.error) console.error(red('⚠ ' + j.textRun.error) + (j.textRun.login ? dim('\n  Bir kez giriş yap: `claude` komutunu çalıştır, sonra tekrar dene.') : ''));
      if (!j.texts) break;
      if (flags.json) return console.log(JSON.stringify(j.texts, null, 2));
      for (const [lang, tx] of Object.entries(j.texts.texts)) {
        if (flags.dil && flags.dil !== lang) continue;
        console.log('\n' + violet(bold(`━━ ${st.langs[lang] || lang} ━━`)) + dim(`  kapak yazısı: ${tx.coverText || ''}`));
        for (const p of j.platforms) {
          const e = tx[p]; if (!e) continue;
          console.log('\n' + bold(st.platforms[p]) + (e.title ? `\n${cyan(e.title)}` : ''));
          console.log(e.description);
        }
      }
      if (j.texts.template) console.log(dim('\n(şablon metin — Claude ile üretmek için: --yeniden)'));
      break;
    }
    case 'video': {
      const id = needId();
      if (!flags.burada) {
        const r = await api(`/api/jobs/${id}/video`, { method: 'POST', body: {} });
        console.log(green('✓ Claude yeni bir terminal penceresinde başlatıldı.'));
        if (r.manual) console.log('Terminal açılamadı, şunu çalıştır:\n  ' + r.command);
        console.log(dim(`  takip:  npm run cli -- durum ${id} --izle`));
        break;
      }
      const r = await api(`/api/jobs/${id}/video`, { method: 'POST', body: { launch: false } });
      const bin = findClaude(); if (!bin) throw new Error('Claude Code CLI bulunamadı.');
      const args = ['--model', r.model, '--session-id', r.sessionId, ...r.addDirs.flatMap(d => ['--add-dir', d]), r.prompt];
      console.log(green(`✓ Claude başlıyor (lider: ${r.model}). Çıkmak için Ctrl+C.`));
      const p = spawn(bin, args, { cwd: r.cwd, stdio: 'inherit', env: cleanEnv() });
      await new Promise(res => p.on('close', res));
      break;
    }
    case 'kapak': case 'cover': {
      const id = needId();
      if (!st.config.chromeConsent) {
        if (!flags.izin) throw new Error('Chrome erişim izni yok. Panelin ayrı Chrome profilini kullanmasına izin vermek için --izin ekle (bir kez, kalıcı).');
        await api('/api/config', { method: 'POST', body: { chromeConsent: true } });
      }
      const j = await api('/api/jobs/' + id);
      const prompt = typeof flags.chatgpt === 'string' ? flags.chatgpt : j.texts?.coverPrompt;
      if (!prompt) throw new Error('İstem yok: önce `metinler` çalıştır ya da --chatgpt "istem" ver.');
      const before = j.files.covers.length;
      await api(`/api/jobs/${id}/chatgpt`, { method: 'POST', body: { prompt } });
      console.log(green('✓ ChatGPT açıldı') + dim(' (giriş yapılmamışsa açılan Chrome penceresinde bir kez giriş yap). Bekleniyor…'));
      for (let i = 0; i < 300; i++) {
        await sleep(3000); const k = await api('/api/jobs/' + id);
        if (k.files.covers.length > before) { console.log(green('🖼  ') + path.join(ROOT, 'jobs', id, k.files.covers[0])); break; }
      }
      break;
    }
    case 'paylas': case 'share': {
      const id = needId();
      if (!st.config.chromeConsent) {
        if (!flags.izin) throw new Error('Chrome erişim izni yok. --izin ekle (bir kez, kalıcı).');
        await api('/api/config', { method: 'POST', body: { chromeConsent: true } });
      }
      const j = await api('/api/jobs/' + id);
      const platforms = list(flags.platformlar || flags.platforms) || j.platforms;
      const lang = flags.dil || j.langs[0];
      const body = { platforms, lang, auto: !!flags.otomatik, mode: flags.zaman ? 'schedule' : 'now', at: flags.zaman ? new Date(flags.zaman).toISOString() : undefined };
      await api(`/api/jobs/${id}/share`, { method: 'POST', body });
      console.log(flags.zaman ? green(`✓ planlandı: ${new Date(flags.zaman).toLocaleString('tr-TR')} — o saatte panel açık olmalı.`)
                              : green('✓ Chrome\'da sekmeler açılıyor: ') + platforms.join(', ') + dim(flags.otomatik ? '' : '\n  Son "Paylaş" tıklaması sende.'));
      break;
    }
    case 'modeller': case 'models': {
      const patch = {};
      if (flags.profil) patch.preset = flags.profil;
      if (flags.lider) Object.assign(patch, { leaderModel: flags.lider, preset: 'ozel' });
      if (Object.keys(patch).length) await api('/api/config', { method: 'POST', body: patch });
      const s = await api('/api/status');
      console.log(bold('Profil: ') + (s.config.preset || '—') + '   ' + bold('Lider: ') + violet(s.config.leaderModel));
      for (const r of s.models.tasks) console.log(`  ${(r.isLeader ? '👑 lider' : r.agent).padEnd(14)} ${cyan(r.model.padEnd(18))} ${dim(r.tr)}`);
      console.log(dim('\nModeller: ' + s.models.choices.map(m => m.id).join(', ')));
      break;
    }
    case 'kullanim': case 'usage': {
      const u = pos[0] ? await api(`/api/jobs/${pos[0]}/usage`) : await api('/api/usage');
      if (!u.models.length) return console.log(dim('Henüz kullanım yok.'));
      const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
      for (const r of u.models) {
        console.log(`${bold(r.model.padEnd(20))} ${violet('█'.repeat(Math.max(1, Math.round(r.pct / 4))))} ${r.pct}%  ${dim(`giriş ${fmt(r.input + r.cacheWrite)} · çıkış ${fmt(r.output)}`)}`);
        console.log(dim('   ' + Object.keys(r.tasks).join(', ')));
      }
      break;
    }
    case 'arayuz': case 'ui': {
      const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
      spawn(opener, [BASE.replace('127.0.0.1', 'localhost')], { stdio: 'ignore', detached: true }).unref();
      console.log(green('✓ ') + BASE.replace('127.0.0.1', 'localhost'));
      break;
    }
    case 'dur': case 'stop': {
      await api('/api/shutdown', { method: 'POST', body: {} }).catch(() => {});
      console.log(green('✓ panel sunucusu durduruldu.'));
      break;
    }
    default: console.log(red(`Bilinmeyen komut: ${cmd}`) + '\n' + HELP); process.exitCode = 1;
  }
}

run().catch(e => { console.error(red('✗ ' + e.message)); process.exitCode = 1; });
