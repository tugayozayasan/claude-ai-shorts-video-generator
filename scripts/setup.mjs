// setup.mjs — ilk kurulum / ortam kontrolü.  npm run setup   (yalnızca kontrol: npm run check)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const SKILL_REPO = process.env.YUMURTA_REPO || 'https://github.com/kodlaciz/yumurta-stili.git';
const ok = m => console.log(`  ✅ ${m}`), warn = m => console.log(`  ⚠️  ${m}`), info = m => console.log(`  • ${m}`);

// .env değerlerini oku (sunucuyla aynı)
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split('\n')) {
  const m = l.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/); if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

console.log('\nYumurta Kafa Video Paneli — kurulum\n');

const [maj, min] = process.versions.node.split('.').map(Number);
(maj > 18 || (maj === 18 && min >= 17)) ? ok(`Node ${process.versions.node}`) : warn(`Node ${process.versions.node} — 18.17+ gerekli`);

if (!CHECK) {
  if (!fs.existsSync(envFile)) { fs.copyFileSync(path.join(ROOT, '.env.example'), envFile); info('.env oluşturuldu (.env.example kopyası)'); }
  const cfg = path.join(ROOT, 'config.json');
  if (!fs.existsSync(cfg)) { fs.copyFileSync(path.join(ROOT, 'config.example.json'), cfg); info('config.json oluşturuldu'); }
  if (!fs.existsSync(path.join(ROOT, 'node_modules/puppeteer-core'))) {
    info('npm install…');
    spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  }
}

const { findClaude } = await import('../lib/claude.mjs');
const { findChrome } = await import('../lib/browser.mjs');
const { findFfmpeg } = await import('../lib/platform.mjs');

const claude = findClaude();
claude ? (ok(`Claude Code: ${claude}`), info('Claude girişi: bir kez `claude` çalıştırıp giriş yap ya da .env içine ANTHROPIC_API_KEY / CLAUDE_CODE_OAUTH_TOKEN yaz. Test: claude -p "merhaba"')) : warn('Claude Code CLI bulunamadı → https://claude.com/claude-code  (ya da .env: CLAUDE_BIN=)');
const chrome = findChrome();
chrome ? ok(`Chrome: ${chrome}`) : warn('Google Chrome bulunamadı (ChatGPT kapağı ve paylaşım için gerekli; .env: CHROME_PATH=)');
const ff = findFfmpeg();
ff ? ok(`ffmpeg: ${ff}`) : warn('ffmpeg bulunamadı (videodan kare alma ve skill için gerekli; .env: FFMPEG=)');

const skill = process.env.YUMURTA_SKILL || path.join(os.homedir(), '.claude/skills/yumurta-stili');
if (fs.existsSync(path.join(skill, 'SKILL.md'))) ok(`yumurta-stili skill: ${skill}`);
else if (CHECK) warn(`yumurta-stili skill yok: ${skill}  →  npm run setup`);
else {
  info(`yumurta-stili skill indiriliyor → ${skill}`);
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  const r = spawnSync('git', ['clone', '--depth', '1', SKILL_REPO, skill], { stdio: 'inherit' });
  r.status === 0 ? ok('skill indirildi') : warn(`git clone başarısız. Elle: git clone ${SKILL_REPO} "${skill}"`);
}
const engine = path.join(skill, 'engine');
if (fs.existsSync(path.join(engine, 'package.json')) && !fs.existsSync(path.join(engine, 'node_modules')) && !CHECK) {
  info('skill motoru için npm install…');
  spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], { cwd: engine, stdio: 'inherit', shell: process.platform === 'win32' });
}
if (fs.existsSync(path.join(skill, 'requirements.txt'))) {
  let py = false; try { execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['--version'], { stdio: 'ignore' }); py = true; } catch {}
  py ? info(`Ses araçları için (bir kez): python3 -m venv ~/.venvs/yumurta && ~/.venvs/yumurta/bin/pip install -r "${path.join(skill, 'requirements.txt')}"`)
     : warn('Python 3 bulunamadı (seslendirme zamanlaması için gerekli)');
}

console.log(`\nBaşlat:  npm start   →  http://localhost:${process.env.PORT || 4747}\n`);
