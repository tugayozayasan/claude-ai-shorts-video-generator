// setup.mjs — first-time setup / environment check.  npm run setup   (check only: npm run check)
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

console.log('\nAI Shorts Video Generator — setup\n');

const [maj, min] = process.versions.node.split('.').map(Number);
(maj > 18 || (maj === 18 && min >= 17)) ? ok(`Node ${process.versions.node}`) : warn(`Node ${process.versions.node} — 18.17+ required`);

if (!CHECK) {
  if (!fs.existsSync(envFile)) { fs.copyFileSync(path.join(ROOT, '.env.example'), envFile); info('.env created (copy of .env.example)'); }
  const cfg = path.join(ROOT, 'config.json');
  if (!fs.existsSync(cfg)) { fs.copyFileSync(path.join(ROOT, 'config.example.json'), cfg); info('config.json created'); }
  if (!fs.existsSync(path.join(ROOT, 'node_modules/puppeteer-core'))) {
    info('npm install…');
    spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  }
}

const { findClaude } = await import('../lib/claude.mjs');
const { findChrome } = await import('../lib/browser.mjs');
const { findFfmpeg } = await import('../lib/platform.mjs');

const claude = findClaude();
claude ? (ok(`Claude Code: ${claude}`), info('Claude sign-in: run `claude` once and sign in, or set ANTHROPIC_API_KEY / CLAUDE_CODE_OAUTH_TOKEN in .env. Test: claude -p "hello"')) : warn('Claude Code CLI not found → https://claude.com/claude-code  (or .env: CLAUDE_BIN=)');
const chrome = findChrome();
chrome ? ok(`Chrome: ${chrome}`) : warn('Google Chrome not found (needed for ChatGPT covers and sharing; .env: CHROME_PATH=)');
const ff = findFfmpeg();
ff ? ok(`ffmpeg: ${ff}`) : warn('ffmpeg not found (needed for frame grabs and the skill; .env: FFMPEG=)');

const skill = process.env.YUMURTA_SKILL || path.join(os.homedir(), '.claude/skills/yumurta-stili');
if (fs.existsSync(path.join(skill, 'SKILL.md'))) ok(`yumurta-stili skill: ${skill}`);
else if (CHECK) warn(`yumurta-stili skill missing: ${skill}  →  npm run setup`);
else {
  info(`downloading the yumurta-stili skill → ${skill}`);
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  const r = spawnSync('git', ['clone', '--depth', '1', SKILL_REPO, skill], { stdio: 'inherit' });
  r.status === 0 ? ok('skill downloaded') : warn(`git clone failed. Manually: git clone ${SKILL_REPO} "${skill}"`);
}
const engine = path.join(skill, 'engine');
if (fs.existsSync(path.join(engine, 'package.json')) && !fs.existsSync(path.join(engine, 'node_modules')) && !CHECK) {
  info('npm install for the skill engine…');
  spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], { cwd: engine, stdio: 'inherit', shell: process.platform === 'win32' });
}
if (fs.existsSync(path.join(skill, 'requirements.txt'))) {
  let py = false; try { execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['--version'], { stdio: 'ignore' }); py = true; } catch {}
  py ? info(`For the voice tools (once): python3 -m venv ~/.venvs/yumurta && ~/.venvs/yumurta/bin/pip install -r "${path.join(skill, 'requirements.txt')}"`)
     : warn('Python 3 not found (needed for voice-over timing)');
}

console.log(`\nStart:  npm start   →  http://localhost:${process.env.PORT || 4747}   ·   terminal: npm run cli -- help\n`);
