// platform.mjs — işletim sistemine göre pano, bildirim, ffmpeg, klasör açma.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';

export const IS_MAC = process.platform === 'darwin';
export const IS_WIN = process.platform === 'win32';

function onPath(name) {
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    for (const ext of IS_WIN ? ['.exe', ''] : ['']) { const p = path.join(dir, name + ext); if (dir && fs.existsSync(p)) return p; }
  }
  return null;
}

export function findFfmpeg() {
  return [process.env.FFMPEG, onPath('ffmpeg'), path.join(os.homedir(), 'bin/ffmpeg'), '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg']
    .filter(Boolean).find(p => fs.existsSync(p)) || null;
}

export function copyToClipboard(text) {
  const cmd = IS_MAC ? ['pbcopy', []] : IS_WIN ? ['clip', []] : onPath('wl-copy') ? ['wl-copy', []] : ['xclip', ['-selection', 'clipboard']];
  return new Promise(res => {
    try { const p = spawn(cmd[0], cmd[1], { stdio: ['pipe', 'ignore', 'ignore'] }); p.on('error', () => res(false)); p.on('close', () => res(true)); p.stdin.end(text); }
    catch { res(false); }
  });
}

export function notify(msg, title = 'Video Paneli') {
  if (IS_MAC) execFile('osascript', ['-e', `display notification ${JSON.stringify(msg)} with title ${JSON.stringify(title)}`], () => {});
  else if (!IS_WIN && onPath('notify-send')) execFile('notify-send', [title, msg], () => {});
  console.log(`[bildirim] ${msg}`);
}

export function revealFolder(dir) {
  execFile(IS_MAC ? 'open' : IS_WIN ? 'explorer' : 'xdg-open', [dir], () => {});
}
