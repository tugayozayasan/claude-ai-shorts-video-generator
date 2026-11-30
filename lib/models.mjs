// models.mjs — Lider model + görev dağıtımı (düşük kullanım için işler ucuz modellere) ve kullanım takibi.
//
// Lider (varsayılan "opus" takma adı = her zaman en yeni Opus; bugün Opus 5.5, Opus 5.6 çıkınca otomatik o)
// planlar, senaryoyu yazar, son kararı ve son kalite kontrolünü verir. Ağır ama mekanik işler Sonnet'e,
// basit/tekrarlı işler Haiku'ya alt ajan olarak verilir. Her ajan .claude/agents/<ad>.md dosyasından gelir;
// panel bu dosyaları ayarlardaki model seçimine göre yeniden yazar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// family: opus|fable|sonnet|haiku · cost: 1 (en ucuz) … 5 · credit: ek kullanım kredisi ister · alias: her zaman ailenin en yenisi
export const MODEL_CHOICES = [
  { id: 'opus',              label: 'Opus · en yeni',     family: 'opus',   cost: 4, alias: true, use: 'Lider: plan, senaryo, son karar (bugün 5.5, 5.6 çıkınca otomatik)' },
  { id: 'claude-opus-5-6',   label: 'Opus 5.6',           family: 'opus',   cost: 4, soon: true, use: 'Yayınlandığında lider' },
  { id: 'claude-opus-5-5',   label: 'Opus 5.5',           family: 'opus',   cost: 4, use: 'Lider, zor sahne kodu, son kontrol' },
  { id: 'claude-opus-5',     label: 'Opus 5',             family: 'opus',   cost: 4, use: 'Lider (eski sürüm)' },
  { id: 'claude-opus-4-8',   label: 'Opus 4.8',           family: 'opus',   cost: 4, use: 'Uzun kod işleri' },
  { id: 'claude-opus-4-7',   label: 'Opus 4.7',           family: 'opus',   cost: 4, use: 'Uzun kod işleri' },
  { id: 'claude-opus-4-6',   label: 'Opus 4.6',           family: 'opus',   cost: 4, use: 'Uzun kod işleri' },
  { id: 'fable',             label: 'Fable · en yeni',    family: 'fable',  cost: 5, alias: true, credit: true, use: 'En zor işler (ek kredi)' },
  { id: 'claude-fable-5-2',  label: 'Fable 5.2',          family: 'fable',  cost: 5, credit: true, use: 'En zor işler (ek kredi)' },
  { id: 'claude-fable-5-1',  label: 'Fable 5.1',          family: 'fable',  cost: 5, credit: true, use: 'En zor işler (ek kredi)' },
  { id: 'claude-fable-5',    label: 'Fable 5',            family: 'fable',  cost: 5, credit: true, use: 'En zor işler (ek kredi)' },
  { id: 'sonnet',            label: 'Sonnet · en yeni',   family: 'sonnet', cost: 2, alias: true, use: 'Araştırma, sahne kodu, kare kontrol, SEO' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5',         family: 'sonnet', cost: 2, use: 'Araştırma, sahne kodu, SEO' },
  { id: 'claude-sonnet-5',   label: 'Sonnet 5',           family: 'sonnet', cost: 2, use: 'SEO, çeviri' },
  { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6',         family: 'sonnet', cost: 2, use: 'SEO, çeviri' },
  { id: 'claude-sonnet-4-5', label: 'Sonnet 4.5',         family: 'sonnet', cost: 2, use: 'Ucuz sahne kodu' },
  { id: 'haiku',             label: 'Haiku · en yeni',    family: 'haiku',  cost: 1, alias: true, use: 'Çeviri, basit metin, durum notu' },
  { id: 'claude-haiku-5-5',  label: 'Haiku 5.5',          family: 'haiku',  cost: 1, use: 'Çeviri, hashtag listesi, durum' },
  { id: 'claude-haiku-4-5',  label: 'Haiku 4.5',          family: 'haiku',  cost: 1, use: 'En ucuz: komut çalıştırma, durum notu' },
];
export const AGENT_MODELS = ['inherit', ...MODEL_CHOICES.map(m => m.id)];
const validModel = m => typeof m === 'string' && /^[\w.-]{2,60}$/.test(m);

// Hazır profiller: lider + görev → model
export const PRESETS = {
  minimum:  { leaderModel: 'opus', planner: '', effort: 'low', agentEffort: 'low', routing: { arastirma: 'claude-haiku-4-5', sahne: 'claude-sonnet-4-5', kare: 'claude-sonnet-4-5', seo: 'claude-haiku-4-5', ceviri: 'claude-haiku-4-5', ses: 'claude-haiku-4-5', durum: 'claude-haiku-4-5' } },
  tasarruf: { leaderModel: 'claude-sonnet-5', planner: 'opus', effort: 'medium', agentEffort: '', routing: { arastirma: 'claude-haiku-5-5', sahne: 'claude-sonnet-5', kare: 'claude-haiku-5-5', seo: 'claude-haiku-5-5', ceviri: 'claude-haiku-5-5', ses: 'claude-haiku-5-5', durum: 'claude-haiku-5-5' } },
  ekonomik: { leaderModel: 'claude-sonnet-5', planner: '', effort: 'medium', agentEffort: '', routing: { arastirma: 'claude-haiku-5-5', sahne: 'claude-sonnet-5', kare: 'claude-haiku-5-5', seo: 'claude-haiku-5-5', ceviri: 'claude-haiku-5-5', ses: 'claude-haiku-5-5', durum: 'claude-haiku-5-5' } },
  dengeli:  { leaderModel: 'opus', planner: '', effort: 'high', agentEffort: '', routing: { arastirma: 'claude-sonnet-5', sahne: 'claude-sonnet-5', kare: 'claude-sonnet-5', seo: 'claude-sonnet-5', ceviri: 'claude-haiku-5-5', ses: 'claude-haiku-5-5', durum: 'claude-haiku-5-5' } },
  kalite:   { leaderModel: 'opus', planner: '', effort: 'high', agentEffort: '', routing: { arastirma: 'opus', sahne: 'opus', kare: 'opus', seo: 'sonnet', ceviri: 'sonnet', ses: 'haiku', durum: 'haiku' } },
};

// Görev → ajan → varsayılan model. "lider" satırları alt ajana verilmez, liderin kendisi yapar.
export const TASKS = [
  { key: 'plan',      agent: null,            model: 'lider',  tr: 'Planlama, görev dağıtımı, son kararlar',            en: 'Planning, delegation, final decisions' },
  { key: 'senaryo',   agent: null,            model: 'lider',  tr: 'Senaryo ve çekim listesi (kanca, "Bakın" dönüşü)',  en: 'Script and shot list' },
  { key: 'son-kontrol', agent: null,          model: 'lider',  tr: 'Son kalite kontrol (fiziksel mantık, stil)',        en: 'Final QA (physical logic, style)' },
  { key: 'arastirma', agent: 'arastirmaci',   model: 'claude-sonnet-5', tr: 'Kaynak/olgu doğrulama, referans repo/video analizi', en: 'Fact checking, reference analysis' },
  { key: 'sahne',     agent: 'sahne-kurucu',  model: 'claude-sonnet-5', tr: 'story.js set/ışık/kamera kodu (liderin listesine göre)', en: 'story.js sets, lights, camera' },
  { key: 'kare',      agent: 'kare-kontrol',  model: 'claude-sonnet-5', tr: 'Kare kare kontrol, kontak sayfası raporu',          en: 'Frame-by-frame checks' },
  { key: 'seo',       agent: 'seo-yazar',     model: 'claude-sonnet-5', tr: 'Açıklama, başlık, hashtag araştırması (her dil)',  en: 'Captions, titles, hashtags' },
  { key: 'ceviri',    agent: 'cevirmen',      model: 'claude-haiku-5-5',  tr: 'Seslendirme metni çevirisi / altyazı dili',         en: 'Voice script translation' },
  { key: 'ses',       agent: 'ses-iscisi',    model: 'claude-haiku-5-5',  tr: 'Whisper zamanlama, boşluk kesme, miks, ffmpeg',      en: 'Timing, trimming, mix, ffmpeg' },
  { key: 'durum',     agent: 'durum-yazici',  model: 'claude-haiku-5-5',  tr: 'status.json ilerleme notları, dosya düzeni',        en: 'Progress notes, file housekeeping' },
];

const AGENT_BODY = {
  'arastirmaci': 'Hikâyenin olgularını güvenilir kaynaklardan doğrula, kaynakları listele; kaynaklar çelişirse rakam verme. Referans GitHub reposu/video verildiyse stilini ve kurallarını çıkar (yalnızca çalışma malzemesi; adını anma). Kısa, maddeli rapor döndür.',
  'sahne-kurucu': 'Brifteki beğenilen video kontak sayfalarını görsel hedef al: çoğunlukla orta/geniş plan, gökyüzü ve set görünür, aydınlık ve doygun; gece/iç mekân da aydınlık kalır. Liderin çekim listesine göre yumurta-stili story.js içinde set, ışık, kamera ve oyuncu kodunu yaz. SKILL.md kurallarına uy (görünür tek anahtar ışık, kamera hiç durmaz, saf siyah yok, W(\'kelime\') ile zamanlama). Değiştirdiğin bölümleri ve açık soruları raporla; senaryoyu değiştirme.',
  'kare-kontrol': 'Önce lider istemindeki "beğenilen video" kontak sayfalarına bak ve videoyu onlarla karşılaştır (plan boyu, gökyüzü, ışık, doygunluk, karanlık/boş kare). Sonra scripts/kalite.mjs ölçümünü çalıştır. Verilen kareleri/kontak sayfasını SKILL.md "Physical logic checklist" ve STIL_KITABI ölçülerine göre denetle. Her sorun için: saniye, plan, sorun, önerilen düzeltme. Sorun yoksa açıkça söyle; tahmin yürütme.',
  'seo-yazar': 'Verilen konu, dil ve platformlar için SEO uyumlu başlık, açıklama ve güncel hashtagleri yaz; hashtagleri açıklamanın sonuna da ekle. İstenen JSON şemasına birebir uy.',
  'cevirmen': 'Seslendirme metnini hedef dile, aynı süre ve ritimde (Türkçe 2.4-2.9 kelime/sn, İngilizce ~3.7) doğal biçimde çevir. "Bakın," dönüşünü hedef dilin karşılığıyla koru. Yalnızca metni döndür.',
  'ses-iscisi': 'Ses hattı komutlarını çalıştır: kelime_saat(_fw).py, bosluk_kes.py, zarf.py, audio/mix.py, ffmpeg. Komutları ve sonuç sürelerini raporla; hata olursa tam hata satırını ver.',
  'durum-yazici': 'İşin status.json dosyasını verilen aşama, yüzde ve kısa Türkçe mesajla güncelle; log dizisine bir satır ekle. Başka dosyaya dokunma.',
};

export function writeAgents(root, routing = {}, effort = '') {
  const dir = path.join(root, '.claude', 'agents');
  fs.mkdirSync(dir, { recursive: true });
  for (const t of TASKS) {
    if (!t.agent) continue;
    const model = validModel(routing[t.key]) ? routing[t.key] : t.model;
    fs.writeFileSync(path.join(dir, `${t.agent}.md`), `---
name: ${t.agent}
description: ${t.tr}. Video panelinin lider modeli bu işi bu ajana devreder.
model: ${model}${/^(low|medium|high)$/.test(effort) ? `\neffort: ${effort}` : ''}
---

${AGENT_BODY[t.agent]}
Raporun en çok 100 kelime olsun: ne yaptın, çıktı dosya yolları, açık sorun. Kod ya da log dökme.
`);
  }
}

export function routingTable(cfg) {
  const leader = cfg.leaderModel || 'opus';
  return TASKS.map(t => ({ ...t, model: t.model === 'lider' ? leader : (validModel(cfg.routing?.[t.key]) ? cfg.routing[t.key] : t.model), isLeader: t.model === 'lider' }));
}

const MANAGER_MODE = `YÖNETİCİ MODU (en düşük kullanım; zorunlu):
- Sen yalnızca karar verir ve emir dağıtırsın: senaryo, çekim listesi, brifler, son onay. Bash/ffmpeg/render/whisper komutlarını kendin ÇALIŞTIRMA; kod dosyalarını kendin AÇMA ya da düzenleme; kare görsellerini tek tek AÇMA. Bunların hepsi ajan işidir.
- Akış: 1) SKILL.md'den yalnızca gereken bölümleri grep ile al. 2) SCRIPT.md'yi (senaryo + çekim listesi) yaz. 3) Birbirinden bağımsız işleri (ör. ses-iscisi ve sahne-kurucu) AYNI mesajda paralel Agent çağrılarıyla başlat. 4) kare-kontrol raporunu oku. 5) Gerekirse TEK düzeltme turu. 6) Son onay için yalnızca bir kontak sayfasına (en çok 1280 px) bak.
- Bir işi bir ajana bir kez, eksiksiz brifle ver; aynı işi parça parça sorma.
- Kısa düşün, ara açıklama yazma, kendi mesajlarını kısa tut: her satırın sonraki her turda yeniden okunur.`;

export function leaderInstructions(cfg) {
  const rows = routingTable(cfg).map(r => `- ${r.tr}: ${r.isLeader ? 'SEN (lider)' : `"${r.agent}" ajanı (model: ${r.model})`}`).join('\n');
  return `MODEL DÜZENİ (kullanımı düşük tutmak için zorunlu):
Sen liderisin (${cfg.leaderModel || 'opus'}). Ağır düşünme gerektiren kısımları kendin yap; geri kalanı Agent aracıyla aşağıdaki alt ajanlara devret (subagent_type = ajan adı). Mekanik/tekrarlı işleri asla kendin yapma.
Alt ajanlar daha küçük modeller: verimi senin brifin belirler. Her devirde eksiksiz bir brif yaz: amaç, tam dosya yolları, uyulacak kurallar (skill'den ilgili maddeleri kopyala), beklenen çıktı ve 'bitti' sayılma ölçütü, yapılmayacaklar. Belirsiz bırakma; ajanın sana geri sormasına gerek kalmasın. Dönen işi kareye/çıktıya bakarak kendin denetle; yetersizse neyin yanlış olduğunu açıkça yazıp aynı ajana geri ver.
${rows}
Her devirden sonra status.json "tasks" dizisine {"task","agent","model","at"} ekle (durum-yazici ajanı yapabilir). Ajanların sonucunu kendin doğrula; "düzelttim" raporuna kare görmeden güvenme.${cfg.effort === 'low' ? `\n\n${MANAGER_MODE}` : ''}`;
}

// ---------- kullanım takibi: Claude Code oturum kayıtlarından (jsonl) ----------
export function projectDir(cwd) {
  return path.join(os.homedir(), '.claude', 'projects', cwd.replace(/[^a-zA-Z0-9]/g, '-'));
}

function addUse(acc, model, u, task) {
  if (!model || !u || model === '<synthetic>') return;
  const m = acc[model] ||= { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, cost: 0, tasks: {} };
  m.input += u.input_tokens || 0; m.output += u.output_tokens || 0;
  m.cacheWrite += u.cache_creation_input_tokens || 0; m.cacheRead += u.cache_read_input_tokens || 0;
  if (task) m.tasks[task] = (m.tasks[task] || 0) + (u.output_tokens || 0) + (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0);
}

function readJsonl(file) {
  try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; }
}

/** Bir oturumun (ve alt ajanlarının) model kullanımını toplar. */
export function sessionUsage(cwd, sessionId, acc = {}) {
  const dir = projectDir(cwd);
  const main = path.join(dir, `${sessionId}.jsonl`);
  const lines = readJsonl(main);
  // Agent çağrılarının açıklamaları → alt ajan dosyalarını görevlere bağlamak için
  const calls = [];
  for (const d of lines) for (const c of d.message?.content || []) {
    if (c?.type === 'tool_use' && (c.name === 'Agent' || c.name === 'Task')) calls.push({ prompt: c.input?.prompt || '', label: [c.input?.subagent_type, c.input?.description].filter(Boolean).join(': ') || 'alt ajan' });
  }
  const seen = new Map();
  for (const d of lines) if (d.type === 'assistant' && d.message?.usage) seen.set(d.message.id || d.uuid, d);
  for (const d of seen.values()) addUse(acc, d.message.model, d.message.usage, d.isSidechain ? 'alt ajan' : 'lider');
  // alt ajan kayıtları: <oturum>/subagents/*.jsonl (veya oturum klasöründeki diğer jsonl'ler)
  const sub = path.join(dir, sessionId);
  const files = [];
  const walk = p => { for (const f of fs.existsSync(p) ? fs.readdirSync(p) : []) { const q = path.join(p, f); if (fs.statSync(q).isDirectory()) walk(q); else if (f.endsWith('.jsonl')) files.push(q); } };
  walk(sub);
  for (const f of files) {
    const ls = readJsonl(f);
    const first = ls.find(d => d.type === 'user');
    const text = typeof first?.message?.content === 'string' ? first.message.content : (first?.message?.content || []).map(c => c.text || '').join('');
    const call = calls.find(c => c.prompt && text && (c.prompt.slice(0, 120) === text.slice(0, 120)));
    const task = call?.label || path.basename(f, '.jsonl').replace(/^agent-/, 'alt ajan ');
    const s = new Map();
    for (const d of ls) if (d.type === 'assistant' && d.message?.usage) s.set(d.message.id || d.uuid, d);
    for (const d of s.values()) addUse(acc, d.message.model, d.message.usage, task);
  }
  return acc;
}

/** claude -p --output-format json çıktısındaki modelUsage → acc */
export function addHeadlessUsage(acc, json, task) {
  for (const [model, u] of Object.entries(json?.modelUsage || {})) {
    const m = acc[model] ||= { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, cost: 0, tasks: {} };
    m.input += u.inputTokens || 0; m.output += u.outputTokens || 0;
    m.cacheWrite += u.cacheCreationInputTokens || 0; m.cacheRead += u.cacheReadInputTokens || 0;
    m.cost += u.costUSD || 0;
    m.tasks[task] = (m.tasks[task] || 0) + (u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheCreationInputTokens || 0);
  }
  return acc;
}

/** Yüzdeler: ağırlık = giriş + çıkış + önbelleğe yazma (önbellekten okuma ayrıca gösterilir). */
export function summarize(acc) {
  const rows = Object.entries(acc).map(([model, m]) => ({ model, ...m, weight: m.input + m.output + m.cacheWrite }));
  const total = rows.reduce((s, r) => s + r.weight, 0) || 1;
  return rows.map(r => ({ ...r, pct: Math.round(r.weight / total * 1000) / 10 })).sort((a, b) => b.weight - a.weight);
}

/** Bir oturumun canlılığı: son etkinlik zamanı ve son adım (araç çağrısı ya da mesaj). */
export function sessionLive(cwd, sessionId) {
  const dir = projectDir(cwd);
  const files = [path.join(dir, `${sessionId}.jsonl`)];
  const sub = path.join(dir, sessionId);
  const walk = p => { for (const f of fs.existsSync(p) ? fs.readdirSync(p) : []) { const q = path.join(p, f); if (fs.statSync(q).isDirectory()) walk(q); else if (f.endsWith('.jsonl')) files.push(q); } };
  walk(sub);
  const ex = files.filter(f => fs.existsSync(f));
  if (!ex.length) return { started: false };
  ex.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  const newest = ex[0], lastAt = fs.statSync(newest).mtimeMs;
  // dosyanın son ~64 KB'ı yeterli
  const fd = fs.openSync(newest, 'r'), size = fs.statSync(newest).size, len = Math.min(size, 65536), buf = Buffer.alloc(len);
  fs.readSync(fd, buf, 0, len, size - len); fs.closeSync(fd);
  const lines = buf.toString('utf8').split('\n').filter(Boolean).reverse();
  let last = '';
  for (const l of lines) {
    let d; try { d = JSON.parse(l); } catch { continue; }
    if (d.type !== 'assistant') continue;
    for (const c of [...(d.message?.content || [])].reverse()) {
      if (c.type === 'tool_use') { const i = c.input || {}; last = `${c.name}: ${i.description || i.command || i.file_path || i.pattern || i.prompt || ''}`.replace(/\s+/g, ' ').slice(0, 160); break; }
      if (c.type === 'text' && c.text.trim()) { last = c.text.trim().replace(/\s+/g, ' ').slice(0, 160); break; }
    }
    if (last) break;
  }
  return { started: true, lastAt, last, agent: newest !== files[0] };
}
