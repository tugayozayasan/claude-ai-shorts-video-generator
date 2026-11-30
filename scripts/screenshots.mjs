// screenshots.mjs — README görsellerini üretir (docs/screenshots/*.jpg). Panel çalışıyor olmalı.
//   npm run screenshots           (bir örnek iş yoksa oluşturur)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { findChrome } from '../lib/browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/screenshots');
const BASE = `http://localhost:${process.env.PORT || 4747}`;
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, body) => (await fetch(BASE + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})).json();

// her zaman nötr bir demo işi (kişisel ayarlar görünmesin), sonunda silinir
const id = (await api('/api/jobs', { topic: 'Hz. Yunus ve balık: karanlıkta edilen dua', langs: ['tr', 'en'], platforms: ['youtube', 'instagram', 'tiktok'], cta: '🌐 https://asantekdigital.com' })).id;
await api(`/api/jobs/${id}/texts`, { mode: 'template' });

const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

async function shot(name, { theme = 'dark', hash = 'new', lang = 'tr', before, full = false } = {}) {
  await page.goto(BASE + '/#' + hash, { waitUntil: 'domcontentloaded' });
  await page.evaluate((th, l) => { localStorage.setItem('theme', th); localStorage.setItem('uiLang', l); }, theme, lang);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#main > *'); await sleep(1200);
  if (before) { await page.evaluate(before); await sleep(500); }
  await page.evaluate(() => document.querySelector('#live')?.classList.add('collapsed'));
  await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 86, fullPage: full });
  console.log('✓', name);
}

await shot('01-yeni-video-koyu');
await shot('02-dil-secici', { before: () => { document.querySelector('[data-multi="langs"] > button').click(); window.scrollTo(0, 260); } });
// kapak kaydı (kapak sekmesi + panel çizimi)
await shot('04-kapak', { hash: `job=${id}&tab=cover`, theme: 'light', before: () => { document.querySelector('#saveCover')?.click(); } });
await shot('03-metinler', { hash: `job=${id}&tab=texts` });
await shot('05-yayin', { hash: `job=${id}&tab=share` });
await shot('06-modeller', { hash: 'models', theme: 'light' });
await shot('07-turk-tema', { theme: 'turk' });
await shot('08-english', { lang: 'en' });

await browser.close();
await fetch(`${BASE}/api/jobs/${id}`, { method: 'DELETE' });
