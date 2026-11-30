#!/usr/bin/env node
// Video kalite kapısı: node scripts/kalite.mjs <video.mp4> [--style yumurta-kafa]
// Referans ("beğendiğim videolar") ölçülerine göre parlaklık, doygunluk ve karanlık kareleri denetler.
// Ayrıca referans ekler: node scripts/kalite.mjs --add <video.mp4> [--style id] [--name ad]
import fs from 'node:fs';
import path from 'node:path';
import { check, addRef } from '../lib/refs.mjs';

const a = process.argv.slice(2);
const opt = k => { const i = a.indexOf(k); return i >= 0 ? a.splice(i, 2)[1] : undefined; };
const style = opt('--style') || 'yumurta-kafa', name = opt('--name'), add = opt('--add');

if (add) {
  const r = await addRef(style, add, name);
  console.log(`Referans eklendi: ${r.id} · parlaklık ${r.luma} · doygunluk ${r.sat} · karanlık %${r.darkPct}`);
} else {
  const f = a[0];
  if (!f || !fs.existsSync(f)) { console.error('Kullanım: node scripts/kalite.mjs <video.mp4> [--style id]'); process.exit(2); }
  const r = await check(f, style);
  const out = path.join(path.dirname(path.resolve(f)), 'kalite.json');
  fs.writeFileSync(out, JSON.stringify({ file: path.basename(f), ...r }, null, 2));
  console.log(`${r.pass ? 'GEÇTİ' : 'KALDI'} · parlaklık ${r.luma}/${r.targets.luma} · doygunluk ${r.sat}/${r.targets.sat} · karanlık %${r.darkPct}/%${r.targets.darkPct}`);
  for (const x of r.fails) console.log('- ' + x);
  process.exit(r.pass ? 0 : 1);
}
