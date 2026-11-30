// ownchrome.mjs — "Kendi Chrome'um" modu: kullanıcının açık Chrome'unda yeni sekme açar (oturumlar açık kalır).
// Otomatik doldurma yok; panel panoya kopyalar, dosyayı Finder'da gösterir ve indirilen görselleri kendisi alır.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { copyToClipboard, IS_MAC, IS_WIN } from './platform.mjs';

/** URL'leri kullanıcının Chrome'unda (açıksa aynı pencerede) yeni sekme olarak açar. */
export function openTabs(urls) {
  const list = [].concat(urls).filter(u => /^https?:\/\//.test(u));
  if (!list.length) return Promise.resolve();
  return new Promise(res => {
    if (IS_MAC) return execFile('open', ['-a', 'Google Chrome', ...list], () => res());
    if (IS_WIN) { for (const u of list) spawn('cmd.exe', ['/c', 'start', '', 'chrome', u], { detached: true, stdio: 'ignore' }).unref(); return res(); }
    const bin = ['google-chrome', 'google-chrome-stable', 'chromium', 'xdg-open'].find(b => fs.existsSync(`/usr/bin/${b}`)) || 'xdg-open';
    spawn(bin, list, { detached: true, stdio: 'ignore' }).unref(); res();
  });
}

/** Dosyayı Finder / Gezgin'de seçili göster (sürükle-bırak için). */
export function revealFile(file) {
  if (IS_MAC) execFile('open', ['-R', file], () => {});
  else if (IS_WIN) execFile('explorer', ['/select,', file], () => {});
  else execFile('xdg-open', [path.dirname(file)], () => {});
}

export const clip = copyToClipboard;

/**
 * İndirilenler klasörünü izler; başladıktan sonra gelen ilk görseli (png/jpg/webp) hedefe kopyalar.
 * ChatGPT'den "indir" denince görsel buraya düşer.
 */
export function watchDownloads(destFile, { timeoutMs = 20 * 60_000, onLog = () => {} } = {}) {
  const dir = path.join(os.homedir(), 'Downloads');
  const since = Date.now() - 2000;
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(dir)) return reject(new Error('İndirilenler klasörü bulunamadı'));
    const seen = new Set(fs.readdirSync(dir));
    const tick = setInterval(() => {
      for (const f of fs.readdirSync(dir)) {
        if (seen.has(f) || !/\.(png|jpe?g|webp)$/i.test(f) || f.endsWith('.crdownload')) continue;
        const p = path.join(dir, f), st = fs.statSync(p);
        if (st.mtimeMs < since || st.size < 10_000) continue;
        seen.add(f);
        const out = destFile.replace(/\.\w+$/, path.extname(f).toLowerCase());
        fs.copyFileSync(p, out);
        clearInterval(tick); clearTimeout(to);
        onLog(`İndirilen görsel alındı: ${f}`);
        return resolve(out);
      }
    }, 2000);
    const to = setTimeout(() => { clearInterval(tick); reject(new Error('20 dk içinde indirilen görsel gelmedi')); }, timeoutMs);
  });
}
