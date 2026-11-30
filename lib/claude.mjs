// claude.mjs — Claude Code CLI'yi bulur ve çalıştırır (macOS / Linux / Windows).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';

const HOME = os.homedir();

/** Panel bir Claude oturumunun içinden başlatıldıysa miras kalan oturum değişkenlerini temizler (yoksa CLI kendi girişini kullanamaz). */
export function cleanEnv() {
  const env = { ...process.env };
  const hosted = 'CLAUDE_CODE_ENTRYPOINT' in env || 'CLAUDECODE' in env;
  for (const k of Object.keys(env)) {
    if (k === 'CLAUDE_CODE_OAUTH_TOKEN') continue;   // kullanıcının kendi token'ı (.env)
    if (/^(CLAUDECODE|CLAUDE_CODE_|CLAUDE_AGENT_SDK_|CLAUDE_PID$|CLAUDE_EFFORT$|CLAUDE_PREVIEW_)/.test(k)) delete env[k];
  }
  if (hosted) delete env.ANTHROPIC_BASE_URL;
  return env;
}
export const isLoginError = msg => /not logged in|please run \/login|invalid api key|authentication/i.test(String(msg));
const WIN = process.platform === 'win32';

function onPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    for (const ext of WIN ? ['.exe', '.cmd', ''] : ['']) {
      const p = path.join(dir, name + ext);
      if (dir && fs.existsSync(p)) return p;
    }
  }
  return null;
}

export function findClaude() {
  if (process.env.CLAUDE_BIN && fs.existsSync(process.env.CLAUDE_BIN)) return process.env.CLAUDE_BIN;
  const direct = [
    onPath('claude'),
    path.join(HOME, '.local/bin', WIN ? 'claude.exe' : 'claude'),
    path.join(HOME, '.claude/local/claude'),
    '/usr/local/bin/claude', '/opt/homebrew/bin/claude',
  ].filter(Boolean);
  for (const p of direct) if (fs.existsSync(p)) return p;
  // macOS: Claude masaüstü uygulamasının içindeki Claude Code (en yeni sürüm)
  const base = path.join(HOME, 'Library/Application Support/Claude/claude-code');
  try {
    const vers = fs.readdirSync(base).filter(v => /^\d/.test(v)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const v of vers) for (const h of fs.readdirSync(path.join(base, v))) {
      const bin = path.join(base, v, h, 'claude.app/Contents/MacOS/claude');
      if (fs.existsSync(bin)) return bin;
    }
  } catch {}
  return null;
}

/** claude -p (headless). JSON çıktısı: { result, modelUsage, total_cost_usd, ... } döndürür. */
export function runClaude(prompt, { cwd, model, fallback, timeoutMs = 8 * 60_000, tools = 'WebSearch,WebFetch', addDirs = [], effort } = {}) {
  const bin = findClaude();
  if (!bin) return Promise.reject(new Error('Claude Code CLI bulunamadı (.env içinde CLAUDE_BIN ile yol verebilirsin).'));
  return new Promise((resolve, reject) => {
    const args = ['-p', prompt, '--output-format', 'json'];
    if (model) args.push('--model', model);
    if (fallback && fallback !== model) args.push('--fallback-model', fallback);
    if (tools) args.push('--allowedTools', tools);
    if (effort) args.push('--effort', effort);
    for (const a of addDirs) args.push('--add-dir', a);
    const ch = spawn(bin, args, { cwd, env: cleanEnv(), stdio: ['ignore', 'pipe', 'pipe'], shell: WIN && bin.endsWith('.cmd') });
    let out = '', err = '';
    const timer = setTimeout(() => { ch.kill('SIGTERM'); reject(new Error('Claude zaman aşımı')); }, timeoutMs);
    ch.stdout.on('data', d => { out += d; });
    ch.stderr.on('data', d => { err += d; });
    ch.on('error', e => { clearTimeout(timer); reject(e); });
    ch.on('close', code => {
      clearTimeout(timer);
      let json; try { json = JSON.parse(out); } catch { json = { result: out }; }
      if (code === 0 && !json.is_error) resolve(json);
      else reject(new Error(`Claude error (${code}): ${(json.result || err || out).toString().slice(-600)}`));
    });
  });
}

/** Yanıttaki ilk geçerli JSON nesnesini çıkarır. */
export function extractJson(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const src = fence ? fence[1] : text;
  const start = src.indexOf('{');
  if (start < 0) throw new Error('Yanıtta JSON yok');
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(src.slice(start, i + 1));
  }
  throw new Error('JSON tamamlanmamış');
}

/**
 * Etkileşimli Claude Code oturumunu yeni bir terminal penceresinde açar (video üretimi uzun sürer; kullanıcı izler/onaylar).
 * Döndürür: { command } — terminal açılamazsa kullanıcı bu komutu kendisi çalıştırabilir.
 */
export async function openClaudeTerminal({ cwd, promptFile, title, model, addDirs = [], sessionId, chrome = false, effort }) {
  const bin = findClaude();
  if (!bin) throw new Error('Claude Code CLI bulunamadı.');
  const dir = promptFile ? path.dirname(promptFile) : fs.mkdtempSync(path.join(os.tmpdir(), 'video-panel-'));
  const flags = [model && ['--model', model], sessionId && ['--session-id', sessionId], chrome && ['--chrome'], effort && ['--effort', effort], ...addDirs.map(d => ['--add-dir', d])].filter(Boolean).flat();

  if (WIN) {
    const ps = path.join(dir, 'claude-baslat.ps1');
    const q = s => `'${String(s).replace(/'/g, "''")}'`;
    fs.writeFileSync(ps, `$host.UI.RawUI.WindowTitle = ${q(title)}\nSet-Location ${q(cwd)}\n& ${q(bin)} ${flags.map(q).join(' ')} ${promptFile ? `-- (Get-Content -Raw ${q(promptFile)})` : ''}\n`);
    const command = `powershell -NoExit -ExecutionPolicy Bypass -File "${ps}"`;
    spawn('cmd.exe', ['/c', 'start', '""', 'powershell', '-NoExit', '-ExecutionPolicy', 'Bypass', '-File', ps], { detached: true, stdio: 'ignore' }).unref();
    return { command };
  }

  const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;
  const script = path.join(dir, process.platform === 'darwin' ? 'claude-baslat.command' : 'claude-baslat.sh');
  fs.writeFileSync(script, [
    '#!/usr/bin/env bash',
    `printf '\\e]0;%s\\a' ${q(title)}`,
    `cd ${q(cwd)}`,
    ...Object.keys(process.env).filter(k => !(k in cleanEnv())).map(k => `unset ${k}`),
    promptFile ? `${q(bin)} ${flags.map(q).join(' ')} -- "$(cat ${q(promptFile)})"` : `${q(bin)} ${flags.map(q).join(' ')}`,
    'code=$?; echo; echo "Claude kapandı (çıkış kodu $code). Pencereyi kapatmak için Enter / Claude exited (code $code). Press Enter to close."; read -r dummy',
    '',
  ].join('\n'), { mode: 0o755 });
  const command = `bash ${q(script)}`;

  if (process.platform === 'darwin') {
    await new Promise((res, rej) => execFile('open', ['-a', 'Terminal', script], e => e ? rej(e) : res()));
    return { command };
  }
  // Linux: bilinen terminallerden ilki
  for (const [term, args] of [['x-terminal-emulator', ['-e', 'bash', script]], ['gnome-terminal', ['--', 'bash', script]], ['konsole', ['-e', 'bash', script]], ['xfce4-terminal', ['-x', 'bash', script]], ['kitty', ['bash', script]], ['xterm', ['-e', 'bash', script]]]) {
    if (onPath(term)) { spawn(term, args, { detached: true, stdio: 'ignore', env: cleanEnv() }).unref(); return { command }; }
  }
  return { command, manual: true };
}

/** Opens a visible terminal that runs an arbitrary shell command (installers that need a password, sign-in). */
export async function openTerminalCommand({ title, cmd, cwd = os.homedir() }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-panel-'));
  if (WIN) {
    const ps = path.join(dir, 'run.ps1');
    fs.writeFileSync(ps, `$host.UI.RawUI.WindowTitle = '${title.replace(/'/g, "''")}'\nSet-Location '${cwd.replace(/'/g, "''")}'\n${cmd}\n`);
    spawn('cmd.exe', ['/c', 'start', '""', 'powershell', '-NoExit', '-ExecutionPolicy', 'Bypass', '-File', ps], { detached: true, stdio: 'ignore' }).unref();
    return { command: cmd };
  }
  const q = s => `'${String(s).replace(/'/g, `'\\''`)}'`;
  const script = path.join(dir, process.platform === 'darwin' ? 'run.command' : 'run.sh');
  fs.writeFileSync(script, ['#!/usr/bin/env bash', `printf '\\e]0;%s\\a' ${q(title)}`, `cd ${q(cwd)}`,
    ...Object.keys(process.env).filter(k => !(k in cleanEnv())).map(k => `unset ${k}`),
    `echo ${q('▶ ' + cmd)}`, cmd, 'echo', `echo ${q('✓ Bitti / Done — bu pencereyi kapatabilirsin / you can close this window.')}`, ''].join('\n'), { mode: 0o755 });
  if (process.platform === 'darwin') {
    await new Promise((res, rej) => execFile('open', ['-a', 'Terminal', script], e => e ? rej(e) : res()));
    return { command: cmd };
  }
  for (const [term, args] of [['x-terminal-emulator', ['-e', 'bash', script]], ['gnome-terminal', ['--', 'bash', script]], ['konsole', ['-e', 'bash', script]], ['xfce4-terminal', ['-x', 'bash', script]], ['kitty', ['bash', script]], ['xterm', ['-e', 'bash', script]]]) {
    if (onPath(term)) { spawn(term, args, { detached: true, stdio: 'ignore', env: cleanEnv() }).unref(); return { command: cmd }; }
  }
  return { command: cmd, manual: true };
}
