// skills.mjs — finds the video-related Claude Code skills installed on this computer (~/.claude/skills)
// so the leader model can reuse their proven tools (word timings, pause trimming, mixing, notifications…).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const SKILLS_DIR = path.join(os.homedir(), '.claude', 'skills');
const VIDEO_RE = /\b(video|shorts?|film|animat\w*|three\.js|speech|tts|voice|narrat\w*|ffmpeg)\b/i;

function frontmatter(file) {
  try {
    const m = fs.readFileSync(file, 'utf8').match(/^---\s*\n([\s\S]*?)\n---/);
    if (!m) return {};
    const out = {};
    for (const line of m[1].split('\n')) { const k = line.match(/^(\w[\w-]*):\s*(.*)$/); if (k) out[k[1]] = k[2].replace(/^["']|["']$/g, ''); }
    return out;
  } catch { return {}; }
}

/** Known reusable tools inside skills (path relative to the skill → what it does). Only listed if the file exists. */
const KNOWN_TOOLS = {
  'tools/kelime_saat_fw.py': 'Whisper (faster-whisper) kelime zamanları → altyazı/kesme senkronu',
  'tools/kelime_saat.py': 'Whisper kelime zamanları (yedek)',
  'tools/bosluk_kes.py': 'seslendirmedeki uzun boşlukları keser',
  'tools/zarf.py': 'ses zarfı / vurgu anları (SFX ve kamera vuruşları için)',
  'tools/ses_al.sh': 'ses kaydı/dönüştürme yardımcısı',
  'tools/bildirim.py': 'iş bitince masaüstü bildirimi',
  'tools/captions.py': 'kelime kelime altyazı üretimi',
  'tools/fit.py': 'sahne sürelerini sese oturtma',
  'tools/sheet.py': 'kontak sayfası (kare kontrolü)',
  'tools/tts.mjs': 'TTS seslendirme yardımcısı',
};

/** Video-related skills on this machine: [{ id, name, description, dir, engine, tools:[{file, what}] }]. */
export function localVideoSkills() {
  let names = [];
  try { names = fs.readdirSync(SKILLS_DIR); } catch { return []; }
  return names.map(id => {
    const dir = path.join(SKILLS_DIR, id), md = path.join(dir, 'SKILL.md');
    if (!fs.existsSync(md) || /live-api/.test(id)) return null;
    const fm = frontmatter(md);
    const engine = fs.existsSync(path.join(dir, 'engine'));
    if (!engine && !VIDEO_RE.test(`${fm.name || ''} ${fm.description || ''}`)) return null;
    const tools = Object.entries(KNOWN_TOOLS).filter(([f]) => fs.existsSync(path.join(dir, f))).map(([f, what]) => ({ file: path.join(dir, f), what }));
    return { id, name: fm.name || id, description: (fm.description || '').slice(0, 220), dir, engine, tools };
  }).filter(Boolean);
}

/** Prompt block: other installed skills the leader may borrow from (the style's own skill excluded). */
export function helperSkillsPrompt(mainDir) {
  const list = localVideoSkills().filter(s => path.resolve(s.dir) !== path.resolve(mainDir || ''));
  if (!list.length) return '';
  const lines = list.map(s => `- ${s.id} (${s.dir})${s.engine ? ' [motor]' : ''}: ${s.description}` +
    s.tools.map(t => `\n    • ${t.file} — ${t.what}`).join(''));
  return `BU BİLGİSAYARDA KURULU DİĞER VİDEO SKILL'LERİ (okuma erişimin var; daha önce bu işlerde kullanıldılar):
${lines.join('\n')}
Kural: Ses zamanlama, boşluk kesme, miks, bildirim gibi işler için yeni kod yazmadan önce bu hazır araçları kullan. Ana stil yine seçili stilin skill'idir; diğer motorlardan yalnızca teknik yöntem ödünç al, onların görünüşünü karıştırma. Gemini/üçüncü taraf API gerektiren skill'leri kullanıcı açıkça istemedikçe kullanma.`;
}

export const helperSkillDirs = mainDir => localVideoSkills().map(s => s.dir).filter(d => path.resolve(d) !== path.resolve(mainDir || ''));
