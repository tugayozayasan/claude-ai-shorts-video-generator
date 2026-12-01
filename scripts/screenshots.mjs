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

// neutral demo jobs (no personal settings shown); deleted at the end. One set per README language.
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

async function shot(dir, name, { theme = 'dark', hash = 'new', lang, before } = {}) {
  await page.goto(BASE + '/#' + hash, { waitUntil: 'domcontentloaded' });
  await page.evaluate((th, l) => { localStorage.setItem('theme', th); localStorage.setItem('uiLang', l); }, theme, lang);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#main > *'); await sleep(1200);
  if (before) { await page.evaluate(before); await sleep(500); }
  await page.evaluate(() => {
    document.querySelector('#live')?.classList.add('collapsed');
    document.querySelectorAll('#main > .note.warn').forEach(n => n.remove());             // local "setup not finished" banner
    document.querySelectorAll('.setup-item code').forEach(c => c.remove());                // local paths
    document.querySelectorAll('.setup-item p').forEach(p => { p.textContent = p.textContent.replace(/\s·\s*$/, ''); });
    const dot = document.querySelector('#setupDot'); if (dot) dot.hidden = true;
    document.querySelectorAll('#jobList li').forEach(li => { if (!/Jonah|Yunus/.test(li.textContent)) li.remove(); });   // only the demo job
  });
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  await page.screenshot({ path: path.join(OUT, dir, name + '.jpg'), type: 'jpeg', quality: 86 });
  console.log('✓', dir, name);
}

const SETS = {
  en: { topic: 'Jonah and the whale: a prayer in the dark', langs: ['en', 'tr'] },
  tr: { topic: 'Hz. Yunus ve balık: karanlıkta edilen dua', langs: ['tr', 'en'] },
};
for (const [lang, demo] of Object.entries(SETS)) {
  const id = (await api('/api/jobs', { topic: demo.topic, langs: demo.langs, videoLangs: [lang], platforms: ['youtube', 'instagram', 'tiktok'], cta: '🌐 https://asantekdigital.com' })).id;
  await api(`/api/jobs/${id}/texts`, { mode: 'template' });
  await shot(lang, '01-new-video', { lang });
  await shot(lang, '02-language-picker', { lang, before: () => { document.querySelector('[data-multi="langs"] > button').click(); window.scrollTo(0, 260); } });
  await shot(lang, '04-cover', { lang, hash: `job=${id}&tab=cover`, theme: 'light', before: () => { document.querySelector('#saveCover')?.click(); } });
  await shot(lang, '03-captions', { lang, hash: `job=${id}&tab=texts` });
  await shot(lang, '05-publish', { lang, hash: `job=${id}&tab=share` });
  await shot(lang, '06-models', { lang, hash: 'models', theme: 'light' });
  await shot(lang, '07-turkish-theme', { lang, theme: 'turk' });
  await shot(lang, '08-setup', { lang, hash: 'setup' });
  await shot(lang, '09-style-picker', { lang, before: () => { window.scrollTo(0, 230); } });
  await shot(lang, '10-style-preview', { lang, before: async () => { window.scrollTo(0, 230); document.querySelector('[data-play]')?.click(); await new Promise(r => setTimeout(r, 2500)); } });
  await fetch(`${BASE}/api/jobs/${id}`, { method: 'DELETE' });
}
await browser.close();
