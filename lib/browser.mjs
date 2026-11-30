// browser.mjs — Panelin kendi Chrome penceresi (kalıcı profil: bir kez giriş yap, hep hatırlasın).
// ChatGPT ile kapak üretimi, canlı ekran yayını ve platform platform paylaşım sekmeleri.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { copyToClipboard, IS_MAC } from './platform.mjs';
import puppeteer from 'puppeteer-core';

export const PROFILE_DIR = path.join(os.homedir(), '.video-panel', 'chrome-profile');
export const events = new EventEmitter();          // 'frame' (jpeg base64), 'log' (metin)
events.setMaxListeners(50);

let browser = null;
let active = null;          // canlı yayında gösterilen sekme
let liveTimer = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (m) => { events.emit('log', `[${new Date().toLocaleTimeString('tr-TR')}] ${m}`); };

export function findChrome() {
  const list = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].filter(Boolean);
  return list.find(p => fs.existsSync(p)) || null;
}

export function isOpen() { return !!(browser && browser.connected); }

export async function ensureBrowser() {
  if (isOpen()) return browser;
  const exe = findChrome();
  if (!exe) throw new Error('Google Chrome bulunamadı (CHROME_PATH ile yol verebilirsin).');
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  log('Panel Chrome penceresi açılıyor…');
  browser = await puppeteer.launch({
    executablePath: exe,
    headless: false,
    userDataDir: PROFILE_DIR,
    defaultViewport: null,
    args: ['--no-first-run', '--no-default-browser-check', '--window-size=1320,940'],
  });
  browser.on('disconnected', () => { browser = null; active = null; log('Chrome kapandı.'); });
  const [first] = await browser.pages();
  if (first) { active = first; }
  startLive();
  return browser;
}

export async function closeBrowser() { if (browser) await browser.close().catch(() => {}); browser = null; }

async function newTab(url) {
  const b = await ensureBrowser();
  const pages = await b.pages();
  // ilk boş sekmeyi yeniden kullan
  let page = pages.find(p => p.url() === 'about:blank' || p.url().startsWith('chrome://newtab'));
  if (!page) page = await b.newPage();
  active = page;
  await page.bringToFront().catch(() => {});
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 }).catch(e => log(`Sayfa yüklenirken uyarı: ${e.message}`));
  return page;
}

// ---------- canlı görüntü (SSE ile panele) ----------
function startLive() {
  if (liveTimer) return;
  liveTimer = setInterval(async () => {
    if (!isOpen() || !active || events.listenerCount('frame') === 0) return;
    try {
      const buf = await active.screenshot({ type: 'jpeg', quality: 55, captureBeyondViewport: false });
      events.emit('frame', Buffer.from(buf).toString('base64'));
    } catch {}
  }, 900);
}

export async function openUrl(url) { await newTab(url); log(`Açıldı: ${url}`); }

// ---------- ChatGPT ile kapak görseli ----------
export async function chatgptImage(prompt, outFile) {
  const page = await newTab('https://chatgpt.com/');
  log('ChatGPT açıldı. Giriş yapılmamışsa Chrome penceresinde bir kez giriş yap (panel bekler, en fazla 10 dk).');
  const box = '#prompt-textarea, div[contenteditable="true"][id*="prompt"], textarea[name="prompt-textarea"]';
  const deadline = Date.now() + 10 * 60_000;
  let warned = false;
  while (Date.now() < deadline) {
    const loggedIn = await page.evaluate(() => !!document.querySelector('[data-testid="profile-button"], [data-testid="accounts-profile-button"], nav [href^="/c/"]')).catch(() => false);
    const hasBox = await page.$(box).catch(() => null);
    if (hasBox && (loggedIn || warned)) break;
    if (hasBox && !loggedIn && !warned) { log('Oturum görünmüyor — ücretsiz/çıkış yapmış modda devam edilecek; görsel üretimi için giriş gerekebilir.'); warned = true; await sleep(4000); continue; }
    await sleep(1500);
  }
  await page.waitForSelector(box, { timeout: 15_000 });
  const before = await countImgs(page);
  await page.click(box);
  await page.keyboard.sendCharacter(prompt);
  await sleep(700);
  const send = await page.$('[data-testid="send-button"], button[aria-label*="Send"], button[aria-label*="Gönder"]');
  if (send) await send.click(); else await page.keyboard.press('Enter');
  log('İstem gönderildi, görsel bekleniyor (1-4 dk)…');

  let lastSrc = null, stable = 0;
  const end = Date.now() + 8 * 60_000;
  while (Date.now() < end) {
    await sleep(2500);
    const info = await page.evaluate((before) => {
      const imgs = [...document.querySelectorAll('[data-message-author-role="assistant"] img, main img[alt]')]
        .filter(i => i.naturalWidth >= 400 && !i.src.startsWith('data:image/svg'));
      const generating = !!document.querySelector('[data-testid="stop-button"], button[aria-label*="Stop"], button[aria-label*="Durdur"]');
      const last = imgs[imgs.length - 1];
      return { n: imgs.length, src: last?.src || null, generating, before };
    }, before).catch(() => null);
    if (!info) continue;
    if (info.n > before && info.src) {
      if (info.src === lastSrc && !info.generating) stable++; else { stable = 0; lastSrc = info.src; }
      if (stable >= 2) break;
    }
    const limit = await page.evaluate(() => /limit|sınır|upgrade|yükselt/i.test(document.querySelector('[data-message-author-role="assistant"]:last-of-type')?.innerText || '')).catch(() => false);
    if (limit && !info.generating && info.n <= before) throw new Error('ChatGPT görsel sınırı/uyarısı verdi — Chrome penceresine bak.');
  }
  if (!lastSrc) throw new Error('Görsel zamanında gelmedi. Chrome penceresinde durumu kontrol et.');
  const dataUrl = await page.evaluate(async (src) => {
    const r = await fetch(src, { credentials: 'include' });
    const b = await r.blob();
    return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); });
  }, lastSrc);
  const [, ext, b64] = dataUrl.match(/^data:image\/(\w+);base64,(.*)$/) || [];
  if (!b64) throw new Error('Görsel indirilemedi.');
  const file = outFile.replace(/\.\w+$/, '.' + (ext === 'jpeg' ? 'jpg' : ext));
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  log(`Kapak kaydedildi: ${path.basename(file)}`);
  return file;
}
async function countImgs(page) {
  return page.evaluate(() => [...document.querySelectorAll('[data-message-author-role="assistant"] img, main img[alt]')].filter(i => i.naturalWidth >= 400).length).catch(() => 0);
}

// ---------- paylaşım ----------
export const SHARE_URLS = {
  youtube: 'https://www.youtube.com/upload',
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/tiktokstudio/upload',
  facebook: 'https://www.facebook.com/reels/create',
  x: 'https://x.com/compose/post',
  linkedin: 'https://www.linkedin.com/feed/?shareActive=true',
};

export const pbcopy = copyToClipboard;
const MOD = IS_MAC ? 'Meta' : 'Control';

async function typeInto(page, sel, text, { clear = true, timeout = 60_000 } = {}) {
  const el = await page.waitForSelector(sel, { visible: true, timeout });
  await el.click();
  if (clear) { await page.keyboard.down(MOD); await page.keyboard.press('a'); await page.keyboard.up(MOD); await page.keyboard.press('Backspace'); }
  await page.keyboard.sendCharacter(text);
}
async function uploadFirst(page, sel, file, timeout = 60_000) {
  const input = await page.waitForSelector(sel, { timeout });
  await input.uploadFile(file);
}
async function clickWhenEnabled(page, sel, timeout = 10 * 60_000) {
  await page.waitForFunction(s => { const b = document.querySelector(s); return b && !b.disabled && b.getAttribute('aria-disabled') !== 'true'; }, { timeout, polling: 1500 }, sel);
  await page.click(sel);
}

/**
 * Bir platform için sekme açar, videoyu yükler, metni doldurur.
 * auto=true ise (deneysel) son "Paylaş/Yayınla" düğmesine de basar; arayüzler sık değiştiği için varsayılan kapalı.
 */
export async function sharePlatform(platform, { video, cover, title, description, auto = false }) {
  const steps = [];
  const step = m => { steps.push(m); log(`${platform}: ${m}`); };
  const page = await newTab(SHARE_URLS[platform]);
  await sleep(2500);
  try {
    if (/login|signin|accounts\.google|auth/i.test(page.url())) {
      step('Giriş gerekli — Chrome penceresinde bir kez giriş yap, sonra tekrar dene.');
      return { ok: false, needsLogin: true, steps };
    }
    switch (platform) {
      case 'youtube': {
        await uploadFirst(page, 'input[type="file"]', video); step('video yüklendi');
        await typeInto(page, '#title-textarea #textbox', title || description.split('\n')[0]); step('başlık yazıldı');
        await typeInto(page, '#description-textarea #textbox', description, { timeout: 20_000 }); step('açıklama yazıldı');
        const nfk = await page.$('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]'); if (nfk) { await nfk.click(); step('"çocuklara özel değil" seçildi'); }
        if (auto) {
          for (let i = 0; i < 3; i++) { await clickWhenEnabled(page, '#next-button'); await sleep(1500); }
          const pub = await page.$('tp-yt-paper-radio-button[name="PUBLIC"]'); if (pub) await pub.click();
          await clickWhenEnabled(page, '#done-button'); step('YAYINLANDI (otomatik)');
        }
        break;
      }
      case 'tiktok': {
        await uploadFirst(page, 'input[type="file"]', video); step('video yüklendi');
        await typeInto(page, '.public-DraftEditor-content, [contenteditable="true"]', description, { timeout: 90_000 }); step('açıklama yazıldı');
        if (auto) { await clickWhenEnabled(page, 'button[data-e2e="post_video_button"]'); step('YAYINLANDI (otomatik)'); }
        break;
      }
      case 'x': {
        await typeInto(page, '[data-testid="tweetTextarea_0"]', description); step('metin yazıldı');
        await uploadFirst(page, 'input[data-testid="fileInput"]', video); step('video yüklendi');
        if (auto) { await clickWhenEnabled(page, '[data-testid="tweetButton"]'); step('YAYINLANDI (otomatik)'); }
        break;
      }
      case 'instagram': {
        const create = await page.waitForSelector('svg[aria-label="New post"], svg[aria-label="Yeni gönderi"], svg[aria-label="Create"], svg[aria-label="Oluştur"]', { timeout: 30_000 }).catch(() => null);
        if (create) { await create.evaluate(s => (s.closest('a,div[role="button"],span') || s).click()); await sleep(1500);
          const post = await page.$('svg[aria-label="Post"], svg[aria-label="Gönderi"]'); if (post) await post.evaluate(s => (s.closest('a,div[role="button"]') || s).click()); }
        await uploadFirst(page, 'input[type="file"]', video, 30_000); step('video seçildi — kırp → İleri → açıklamayı yapıştır (panoda)');
        await pbcopy(description); step('açıklama panoya kopyalandı');
        break;
      }
      case 'facebook': {
        await uploadFirst(page, 'input[type="file"]', video, 45_000); step('video yüklendi — İleri adımlarında açıklamayı yapıştır (panoda)');
        await pbcopy(description); step('açıklama panoya kopyalandı');
        break;
      }
      case 'linkedin': {
        await typeInto(page, '.ql-editor', description, { timeout: 30_000 }); step('metin yazıldı — videoyu "Medya ekle" ile seç');
        break;
      }
    }
    if (!auto) step('Hazır. Son kontrolü yapıp "Paylaş/Yayınla"ya sen bas.');
    return { ok: true, steps };
  } catch (e) {
    await pbcopy(description);
    step(`otomatik adım tamamlanamadı (${e.message.split('\n')[0]}). Açıklama panoya kopyalandı, sekmede elle devam et.`);
    return { ok: false, steps };
  }
}
