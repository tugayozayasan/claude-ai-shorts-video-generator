// setup.mjs — checks every requirement and installs what is missing.
// Modes: auto (runs here, log streams to the UI) · terminal (needs a password/prompt → opens a visible terminal) · link (opens a download page).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { findClaude, runClaude, cleanEnv, isLoginError, openTerminalCommand } from './claude.mjs';
import { findChrome } from './browser.mjs';
import { findFfmpeg } from './platform.mjs';
import { listStyles, skillDir, STYLES_DIR } from './styles.mjs';

export const setupEvents = new EventEmitter();
const HOME = os.homedir();
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const VENV = path.join(HOME, '.venvs', 'yumurta');
const venvPython = () => path.join(VENV, WIN ? 'Scripts/python.exe' : 'bin/python');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function onPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter).concat(['/opt/homebrew/bin', '/usr/local/bin', path.join(HOME, '.local/bin')])) {
    for (const ext of WIN ? ['.exe', '.cmd', ''] : ['']) { const p = path.join(dir, name + ext); if (dir && fs.existsSync(p)) return p; }
  }
  return null;
}
const pkgMgr = () => MAC ? (onPath('brew') ? 'brew' : null) : WIN ? (onPath('winget') ? 'winget' : null) : (onPath('apt-get') ? 'apt' : onPath('dnf') ? 'dnf' : onPath('pacman') ? 'pacman' : null);
function sysInstall(pkgs, url) {
  const m = pkgMgr();
  if (m === 'brew') return { mode: 'auto', cmd: `brew install ${pkgs.brew}` };
  if (m === 'winget') return { mode: 'auto', cmd: `winget install -e --id ${pkgs.winget} --accept-package-agreements --accept-source-agreements` };
  if (m === 'apt') return { mode: 'terminal', cmd: `sudo apt-get update && sudo apt-get install -y ${pkgs.apt}` };
  if (m === 'dnf') return { mode: 'terminal', cmd: `sudo dnf install -y ${pkgs.dnf || pkgs.apt}` };
  if (m === 'pacman') return { mode: 'terminal', cmd: `sudo pacman -S --noconfirm ${pkgs.pacman || pkgs.apt}` };
  return { mode: 'link', url };
}

// Claude sign-in test result (cached for this server run)
let auth = { state: 'unknown' };   // unknown | testing | ok | login | error
export async function testClaude() {
  if (!findClaude()) return (auth = { state: 'missing' });
  auth = { state: 'testing' };
  emit('claudeAuth', 'claude -p "Reply with OK" --model haiku');
  try {
    const r = await runClaude('Reply with exactly: OK', { model: 'haiku', tools: '', timeoutMs: 120_000, cwd: os.tmpdir() });
    auth = { state: 'ok', model: Object.keys(r.modelUsage || {})[0] };
    emit('claudeAuth', '✓ ' + String(r.result).trim().slice(0, 60), true, true);
  } catch (e) {
    auth = { state: isLoginError(e.message) ? 'login' : 'error', error: e.message.slice(0, 300) };
    emit('claudeAuth', '✗ ' + auth.error, true, false);
  }
  return auth;
}

export function checks(skillOverride) {
  const styles = listStyles(skillOverride);
  const def = styles.find(s => s.id === 'yumurta-kafa') || styles[0];
  const reqFile = def ? path.join(skillDir(def, skillOverride) || '', 'requirements.txt') : null;
  const list = [
    { id: 'node', required: true, ok: true, detail: `Node ${process.versions.node}` },
    { id: 'deps', required: true, ok: fs.existsSync(path.join(ROOT, 'node_modules/puppeteer-core')), install: { mode: 'auto', cmd: 'npm install', cwd: ROOT } },
    { id: 'claude', required: true, ok: !!findClaude(), detail: findClaude() || '',
      install: WIN ? { mode: 'auto', cmd: 'irm https://claude.ai/install.ps1 | iex' } : { mode: 'auto', cmd: 'curl -fsSL https://claude.ai/install.sh | bash' } },
    { id: 'claudeAuth', required: true, ok: auth.state === 'ok', state: auth.state, detail: auth.error || auth.model || '', install: { mode: 'login' } },
    { id: 'git', required: true, ok: !!onPath('git'), install: MAC && !onPath('brew') ? { mode: 'auto', cmd: 'xcode-select --install' } : sysInstall({ brew: 'git', winget: 'Git.Git', apt: 'git' }, 'https://git-scm.com/downloads') },
    { id: 'ffmpeg', required: true, ok: !!findFfmpeg(), detail: findFfmpeg() || '', install: sysInstall({ brew: 'ffmpeg', winget: 'Gyan.FFmpeg', apt: 'ffmpeg' }, 'https://ffmpeg.org/download.html') },
    { id: 'python', required: true, ok: !!(onPath('python3') || (WIN && onPath('python'))), install: sysInstall({ brew: 'python@3.12', winget: 'Python.Python.3.12', apt: 'python3 python3-venv python3-pip', dnf: 'python3', pacman: 'python' }, 'https://www.python.org/downloads/') },
    { id: 'chrome', required: false, ok: !!findChrome(), detail: findChrome() || '', install: MAC && onPath('brew') ? { mode: 'auto', cmd: 'brew install --cask google-chrome' } : WIN && onPath('winget') ? { mode: 'auto', cmd: 'winget install -e --id Google.Chrome --accept-package-agreements --accept-source-agreements' } : { mode: 'link', url: 'https://www.google.com/chrome/' } },
  ];
  for (const s of styles.filter(s => s.skill)) {
    list.push({ id: 'skill:' + s.id, required: s.id === 'yumurta-kafa', ok: s.installed, name: s.name, detail: s.skillPath,
      install: s.repo ? { mode: 'auto', skill: s.id } : { mode: 'none' } });
  }
  if (reqFile && fs.existsSync(reqFile)) {
    list.push({ id: 'voice', required: true, ok: fs.existsSync(venvPython()), detail: VENV,
      install: { mode: 'auto', cmd: `${WIN ? 'python' : 'python3'} -m venv "${VENV}" && "${venvPython()}" -m pip install -r "${reqFile}"` } });
  }
  return list;
}

function emit(id, line, done = false, ok = null) { setupEvents.emit('setup', { id, line: String(line).replace(/\x1b\[[0-9;]*m/g, ''), done, ok }); }

function runCmd(id, cmd, cwd) {
  return new Promise(resolve => {
    emit(id, '$ ' + cmd);
    const sh = WIN ? spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], { cwd, env: cleanEnv() })
                   : spawn('bash', ['-lc', cmd], { cwd, env: { ...cleanEnv(), NONINTERACTIVE: '1', HOMEBREW_NO_AUTO_UPDATE: '1' } });
    const pipe = d => String(d).split(/\r?\n/).filter(Boolean).forEach(l => emit(id, l));
    sh.stdout.on('data', pipe); sh.stderr.on('data', pipe);
    sh.on('error', e => { emit(id, e.message); resolve(false); });
    sh.on('close', code => resolve(code === 0));
  });
}

const running = new Set();
export async function install(id, skillOverride) {
  if (running.has(id)) return { running: true };
  const c = checks(skillOverride).find(x => x.id === id);
  if (!c) throw new Error('unknown item');
  const inst = c.install || {};
  if (inst.mode === 'login') { const r = await openTerminalCommand({ title: 'Claude sign-in', cmd: `"${findClaude()}"` }); return { mode: 'terminal', ...r }; }
  if (inst.mode === 'terminal') { const r = await openTerminalCommand({ title: `Install ${id}`, cmd: inst.cmd }); return { mode: 'terminal', ...r }; }
  if (inst.mode === 'link') return { mode: 'link', url: inst.url };
  if (inst.mode !== 'auto') return { mode: 'none' };
  running.add(id);
  (async () => {
    let ok;
    if (inst.skill) {
      const s = listStyles(skillOverride).find(x => x.id === inst.skill);
      const dir = s.skillPath;
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      ok = fs.existsSync(path.join(dir, 'SKILL.md')) ? true : await runCmd(id, `git clone --depth 1 "${s.repo}" "${dir}"`);
      if (ok && s.overlay) {   // style ships its own files on top of the cloned skill (e.g. blok-kafa: voxel cast over claude-3d-animated-shorts)
        const src = path.join(STYLES_DIR, s.id, s.overlay);
        try { fs.cpSync(src, dir, { recursive: true }); emit(id, `overlay ${s.overlay}/ → ${dir}`); } catch (e) { emit(id, 'overlay failed: ' + e.message); ok = false; }
      }
      if (ok && fs.existsSync(path.join(dir, 'engine/package.json'))) ok = await runCmd(id, 'npm install', path.join(dir, 'engine'));
      if (ok && s.postInstall) ok = await runCmd(id, s.postInstall, dir);
    } else ok = await runCmd(id, inst.cmd, inst.cwd);
    running.delete(id);
    emit(id, ok ? '✓ done' : '✗ failed — see the log above', true, ok);
    if (id === 'claude' && ok) testClaude();
  })();
  return { mode: 'auto', started: true };
}
export const isRunning = id => running.has(id);
