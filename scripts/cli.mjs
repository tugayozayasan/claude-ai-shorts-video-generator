#!/usr/bin/env node
// cli.mjs — use the panel from the terminal, no UI. Starts the panel server in the background if needed.
//   npm run cli -- help          (Turkish commands and flags work too: yeni, liste, --diller …)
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
const UI_URL = BASE.replace('127.0.0.1', 'localhost');
const tty = process.stdout.isTTY;
const c = (n, s) => tty ? `\x1b[${n}m${s}\x1b[0m` : s;
const bold = s => c(1, s), dim = s => c(2, s), green = s => c(32, s), red = s => c(31, s), violet = s => c(35, s), cyan = s => c(36, s);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- arguments (English first; Turkish aliases) ----------
const CMD_ALIAS = { yardim: 'help', yeni: 'new', liste: 'list', durum: 'status', metinler: 'texts', kapak: 'cover', paylas: 'share', modeller: 'models', kullanim: 'usage', arayuz: 'ui', dur: 'stop', stiller: 'styles', kurulum: 'doctor' };
const FLAG_ALIAS = { diller: 'langs', 'video-dilleri': 'video-langs', platformlar: 'platforms', sure: 'duration', notlar: 'notes', sablon: 'template', izle: 'watch', dil: 'lang', burada: 'here', zaman: 'at', otomatik: 'auto', izin: 'allow', profil: 'preset', lider: 'leader', yeniden: 'regenerate', stil: 'style' };
const argv = process.argv.slice(2);
let cmd = argv[0] && !argv[0].startsWith('-') ? argv.shift() : 'help';
cmd = CMD_ALIAS[cmd] || cmd;
const flags = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    let [k, v] = a.slice(2).split('=');
    k = FLAG_ALIAS[k] || k;
    flags[k] = v ?? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true);
  } else pos.push(a);
}
const list = v => (typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : undefined);

// ---------- server ----------
async function ensureServer() {
  try { await fetch(BASE + '/api/status'); return; } catch {}
  process.stderr.write(dim(`• starting the panel server in the background (${UI_URL}; stop it with: npm run cli -- stop)\n`));
  const child = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { cwd: ROOT, stdio: 'ignore', env: process.env, detached: true });
  child.unref();
  for (let i = 0; i < 40; i++) { await sleep(250); try { await fetch(BASE + '/api/status'); return; } catch {} }
  throw new Error('Could not start the server. Try `npm start`.');
}
async function api(p, opt = {}) {
  const r = await fetch(BASE + p, { ...opt, headers: { 'Content-Type': 'application/json' }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && r.status !== 202) throw new Error(j.error || r.statusText);
  return j;
}
const needId = () => { const id = pos[0] || flags.id; if (!id) throw new Error('A job id is required. See them with `list`.'); return id; };
const bar = p => { const n = Math.round((p || 0) / 5); return violet('█'.repeat(n)) + dim('░'.repeat(20 - n)) + ` ${p || 0}%`; };
async function needChrome(st) {
  if (st.config.chromeConsent) return;
  if (!flags.allow) throw new Error('No Chrome access yet. Add --allow once to let the panel use its own separate Chrome profile (permanent; revoke in Settings).');
  await api('/api/config', { method: 'POST', body: { chromeConsent: true } });
}

// ---------- commands ----------
const HELP = `
${bold('🥚 AI Shorts Video Generator — terminal mode')}

${bold('Usage')}   npm run cli -- <command> [options]      ${dim('(or after `npm link`: ai-shorts <command>)')}

${bold('Commands')}
  ${cyan('new')} "<story or topic>"            Create a job (caption generation starts right away)
      --ref <url>                   Reference video or GitHub repo (optional)
      --langs en,tr                 Caption languages          (default: en)
      --video-langs en              Voice-over languages       (default: en)
      --platforms youtube,instagram,tiktok,facebook,x,linkedin
      --duration 45                 30–65 s
      --style <id>                  Video style (see: styles; default: yumurta-kafa)
      --notes "<text>"   --cta "<link>"   --template (quick template instead of Claude)
  ${cyan('list')}                           All jobs
  ${cyan('status')} <id> [--watch]           Progress; --watch follows it live
  ${cyan('texts')} <id> [--lang en] [--json] [--regenerate] [--template]
                                    Titles, descriptions, hashtags
  ${cyan('video')} <id> [--here]             Make the video with Claude. --here runs it in this terminal
  ${cyan('cover')} <id> --chatgpt ["prompt"] [--allow]
                                    Cover image with ChatGPT (panel's own Chrome)
  ${cyan('share')} <id> --platforms youtube,x [--lang en] [--at 2026-12-01T20:00] [--auto] [--allow]
  ${cyan('models')} [--preset economy|balanced|quality] [--leader opus]
                                    Leader model and task routing
  ${cyan('usage')} [<id>]                    Which model was used how much, for what
  ${cyan('styles')}                         Available video styles
  ${cyan('doctor')} [--install]               Check requirements; --install installs what is missing
  ${cyan('ui')}                             Open the web UI
  ${cyan('stop')}                           Stop the background panel server

${bold('Example')}
  npm run cli -- new "Jonah and the whale" --langs en,tr,ar --platforms youtube,tiktok
  npm run cli -- video <id> --here

${dim('Türkçe: yeni, liste, durum, metinler, kapak, paylas, modeller, kullanim, arayuz, dur · --diller, --platformlar, --burada …')}
`;
const PRESET = { economy: 'ekonomik', balanced: 'dengeli', quality: 'kalite', ekonomik: 'ekonomik', dengeli: 'dengeli', kalite: 'kalite' };

async function run() {
  if (['help', '-h', '--help'].includes(cmd)) return console.log(HELP);
  if (cmd === 'stop') { await api('/api/shutdown', { method: 'POST', body: {} }).catch(() => {}); return console.log(green('✓ panel server stopped.')); }
  await ensureServer();
  const st = await api('/api/status');

  switch (cmd) {
    case 'new': {
      const topic = pos.join(' ').trim();
      if (topic.length < 3) throw new Error('A story or topic is required:  npm run cli -- new "topic"');
      const job = await api('/api/jobs', { method: 'POST', body: {
        topic, ref: flags.ref, langs: list(flags.langs), videoLangs: list(flags['video-langs']),
        platforms: list(flags.platforms), duration: flags.duration, style: flags.style, notes: flags.notes, cta: flags.cta } });
      console.log(green('✓ job created: ') + bold(job.id));
      console.log(dim(`  captions: ${job.langs.join(', ')} · voice: ${job.videoLangs.join(', ')} · platforms: ${job.platforms.join(', ')} · ${job.duration} s`));
      await api(`/api/jobs/${job.id}/texts`, { method: 'POST', body: { mode: flags.template || !st.claude ? 'template' : 'claude' } });
      console.log(dim(`  captions are being written… next:  npm run cli -- texts ${job.id}`));
      console.log(dim(`  make the video:                    npm run cli -- video ${job.id} --here`));
      break;
    }
    case 'list': {
      const jobs = await api('/api/jobs');
      if (!jobs.length) return console.log(dim('No jobs yet.  npm run cli -- new "topic"'));
      for (const j of jobs) console.log(`${bar(j.percent)}  ${bold(j.title)}\n  ${dim(j.id + ' · ' + j.stage + (j.videos ? ` · ${j.videos} video(s)` : ''))}`);
      break;
    }
    case 'status': {
      const id = needId();
      for (;;) {
        const j = await api('/api/jobs/' + id);
        if (flags.watch && tty) process.stdout.write('\x1b[2J\x1b[H');
        console.log(bold(j.title));
        console.log(`${bar(j.status.percent)}  ${j.status.stage}  ${dim(j.status.message || '')}`);
        if (j.status.log?.length) console.log(dim(j.status.log.slice(-8).join('\n')));
        for (const v of j.files.videos) console.log(green('🎬 ') + path.join(ROOT, 'jobs', id, v));
        for (const k of j.files.covers) console.log(green('🖼  ') + path.join(ROOT, 'jobs', id, k));
        if (!flags.watch || j.status.stage === 'bitti' || j.status.stage === 'hata') break;
        await sleep(3000);
      }
      break;
    }
    case 'texts': {
      const id = needId();
      let j = await api('/api/jobs/' + id);
      if (flags.template || flags.regenerate || !j.texts) {
        await api(`/api/jobs/${id}/texts`, { method: 'POST', body: { mode: flags.template || !st.claude ? 'template' : 'claude' } });
      }
      process.stderr.write(dim('• waiting'));
      for (let i = 0; i < 400; i++) { j = await api('/api/jobs/' + id); if (j.textRun !== 'running' && j.texts) break; if (j.textRun?.error) break; process.stderr.write(dim('.')); await sleep(2000); }
      process.stderr.write('\n');
      if (j.textRun?.error) console.error(red('⚠ ' + j.textRun.error) + (j.textRun.login ? dim('\n  Sign in once: run `claude`, then try again.') : ''));
      if (!j.texts) break;
      if (flags.json) return console.log(JSON.stringify(j.texts, null, 2));
      for (const [lang, tx] of Object.entries(j.texts.texts)) {
        if (typeof flags.lang === 'string' && flags.lang !== lang) continue;
        console.log('\n' + violet(bold(`━━ ${st.langs[lang] || lang} ━━`)) + dim(`  cover text: ${tx.coverText || ''}`));
        for (const p of j.platforms) {
          const e = tx[p]; if (!e) continue;
          console.log('\n' + bold(st.platforms[p]) + (e.title ? `\n${cyan(e.title)}` : ''));
          console.log(e.description);
        }
      }
      if (j.texts.template) console.log(dim('\n(template text — generate with Claude: --regenerate)'));
      break;
    }
    case 'video': {
      const id = needId();
      if (!flags.here) {
        const r = await api(`/api/jobs/${id}/video`, { method: 'POST', body: {} });
        console.log(green('✓ Claude started in a new terminal window.'));
        if (r.manual) console.log('Could not open a terminal; run this yourself:\n  ' + r.command);
        console.log(dim(`  follow:  npm run cli -- status ${id} --watch`));
        break;
      }
      const r = await api(`/api/jobs/${id}/video`, { method: 'POST', body: { launch: false } });
      const bin = findClaude(); if (!bin) throw new Error('Claude Code CLI not found.');
      const args = ['--model', r.model, '--session-id', r.sessionId, ...(r.chrome ? ['--chrome'] : []), ...r.addDirs.flatMap(d => ['--add-dir', d]), '--', r.prompt];
      console.log(green(`✓ starting Claude (leader: ${r.model}). Ctrl+C to quit.`));
      const p = spawn(bin, args, { cwd: r.cwd, stdio: 'inherit', env: cleanEnv() });
      await new Promise(res => p.on('close', res));
      break;
    }
    case 'cover': {
      const id = needId();
      await needChrome(st);
      const j = await api('/api/jobs/' + id);
      const prompt = typeof flags.chatgpt === 'string' ? flags.chatgpt : j.texts?.coverPrompt;
      if (!prompt) throw new Error('No prompt: run `texts` first or pass --chatgpt "prompt".');
      const before = j.files.covers.length;
      await api(`/api/jobs/${id}/chatgpt`, { method: 'POST', body: { prompt } });
      console.log(green('✓ ChatGPT opened') + dim(' (if not signed in, sign in once in the Chrome window that opened). Waiting…'));
      for (let i = 0; i < 300; i++) {
        await sleep(3000); const k = await api('/api/jobs/' + id);
        if (k.files.covers.length > before) { console.log(green('🖼  ') + path.join(ROOT, 'jobs', id, k.files.covers[0])); break; }
      }
      break;
    }
    case 'share': {
      const id = needId();
      await needChrome(st);
      const j = await api('/api/jobs/' + id);
      const platforms = list(flags.platforms) || j.platforms;
      const lang = typeof flags.lang === 'string' ? flags.lang : j.langs[0];
      const at = typeof flags.at === 'string' ? new Date(flags.at) : null;
      await api(`/api/jobs/${id}/share`, { method: 'POST', body: { platforms, lang, auto: !!flags.auto, mode: at ? 'schedule' : 'now', at: at?.toISOString() } });
      console.log(at ? green(`✓ scheduled for ${at.toLocaleString()} — the panel must be running then.`)
                     : green('✓ opening tabs in Chrome: ') + platforms.join(', ') + dim(flags.auto ? '' : '\n  The final "Post" click is yours.'));
      break;
    }
    case 'models': {
      const patch = {};
      if (flags.preset) patch.preset = PRESET[flags.preset] || flags.preset;
      if (flags.leader) Object.assign(patch, { leaderModel: flags.leader, preset: 'ozel' });
      if (Object.keys(patch).length) await api('/api/config', { method: 'POST', body: patch });
      const s = await api('/api/status');
      const names = { ekonomik: 'economy', dengeli: 'balanced', kalite: 'quality', ozel: 'custom' };
      console.log(bold('Preset: ') + (names[s.config.preset] || s.config.preset || '—') + '   ' + bold('Leader: ') + violet(s.config.leaderModel));
      for (const r of s.models.tasks) console.log(`  ${(r.isLeader ? '👑 leader' : r.agent).padEnd(14)} ${cyan(r.model.padEnd(18))} ${dim(r.en)}`);
      console.log(dim('\nModels: ' + s.models.choices.map(m => m.id).join(', ')));
      break;
    }
    case 'usage': {
      const u = pos[0] ? await api(`/api/jobs/${pos[0]}/usage`) : await api('/api/usage');
      if (!u.models.length) return console.log(dim('No usage yet.'));
      const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
      for (const r of u.models) {
        console.log(`${bold(r.model.padEnd(20))} ${violet('█'.repeat(Math.max(1, Math.round(r.pct / 4))))} ${r.pct}%  ${dim(`in ${fmt(r.input + r.cacheWrite)} · out ${fmt(r.output)}`)}`);
        console.log(dim('   ' + Object.keys(r.tasks).join(', ')));
      }
      break;
    }
    case 'styles': {
      for (const st of await api('/api/styles')) console.log(`${bold(st.id.padEnd(16))} ${st.name.en}${st.installed ? '' : red('  (not installed — npm run cli -- doctor --install)')}\n  ${dim(st.description.en)}`);
      break;
    }
    case 'doctor': {
      if (flags.install) {
        const r = await api('/api/setup/install-all', { method: 'POST', body: {} });
        console.log(dim('• installing: ' + (r.queued.join(', ') || 'nothing')));
        for (let i = 0; i < 900 && r.queued.length; i++) { await sleep(2000); const s2 = await api('/api/setup'); if (!s2.items.some(x => x.running)) break; }
      }
      let su = await api('/api/setup');
      if (su.items.find(x => x.id === 'claudeAuth')?.state === 'unknown' && su.items.find(x => x.id === 'claude')?.ok) {
        process.stderr.write(dim('• testing the Claude connection…\n')); await api('/api/setup/test', { method: 'POST', body: {} }); su = await api('/api/setup');
      }
      for (const it of su.items) console.log(`${it.ok ? green('✓') : it.required ? red('✗') : c(33, '!')} ${it.id.padEnd(22)} ${dim(it.detail || '')}${!it.ok && it.install?.mode === 'terminal' ? dim('\n    run: ' + it.install.cmd) : ''}${!it.ok && it.install?.mode === 'link' ? dim('\n    download: ' + it.install.url) : ''}`);
      console.log(su.ready ? green('\nAll required items are ready.') : red('\nSome required items are missing.') + dim(' Try: npm run cli -- doctor --install  (Claude sign-in: run `claude` once)'));
      break;
    }
    case 'ui': {
      const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
      spawn(opener, [UI_URL], { stdio: 'ignore', detached: true }).unref();
      console.log(green('✓ ') + UI_URL);
      break;
    }
    default: console.log(red(`Unknown command: ${cmd}`) + '\n' + HELP); process.exitCode = 1;
  }
}

run().catch(e => { console.error(red('✗ ' + e.message)); process.exitCode = 1; });
