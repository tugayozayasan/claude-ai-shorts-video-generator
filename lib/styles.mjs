// styles.mjs — video styles. Each style is a folder: styles/<id>/style.json (+ poster image, optional preview video).
// A style points at a Claude Code skill (folder under ~/.claude/skills or an absolute path) that knows how to make it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const STYLES_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'styles');
const SKILLS = path.join(os.homedir(), '.claude', 'skills');

export const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'style';

export function skillDir(style, override) {
  if (!style?.skill) return null;
  if (path.isAbsolute(style.skill)) return style.skill;
  if (style.id === 'yumurta-kafa' && override) return override;   // YUMURTA_SKILL / settings override
  return path.join(SKILLS, style.skill);
}

export function listStyles(skillOverride) {
  if (!fs.existsSync(STYLES_DIR)) return [];
  return fs.readdirSync(STYLES_DIR).map(id => {
    try {
      const s = JSON.parse(fs.readFileSync(path.join(STYLES_DIR, id, 'style.json'), 'utf8'));
      s.id = id;
      const dir = skillDir(s, skillOverride);
      s.skillPath = dir;
      s.installed = !s.skill || !!(dir && fs.existsSync(path.join(dir, 'SKILL.md')) && (s.requires || []).every(r => fs.existsSync(path.join(dir, r))));
      s.hasImage = !!(s.preview?.image && fs.existsSync(path.join(STYLES_DIR, id, s.preview.image)));
      s.hasVideo = !!previewVideo(s, skillOverride);
      return s;
    } catch { return null; }
  }).filter(Boolean).concat(autoStyles()).sort((a, b) => (a.order ?? 50) - (b.order ?? 50) || a.id.localeCompare(b.id));
}

/** Skills on this computer that have a render engine but no style folder yet → offered as styles automatically. */
function autoStyles() {
  const used = new Set();
  try { for (const id of fs.readdirSync(STYLES_DIR)) { try { used.add(JSON.parse(fs.readFileSync(path.join(STYLES_DIR, id, 'style.json'), 'utf8')).skill); } catch {} } } catch {}
  let names = []; try { names = fs.readdirSync(SKILLS); } catch {}
  return names.filter(n => !used.has(n) && fs.existsSync(path.join(SKILLS, n, 'SKILL.md')) && fs.existsSync(path.join(SKILLS, n, 'engine'))).map(n => {
    const txt = fs.readFileSync(path.join(SKILLS, n, 'SKILL.md'), 'utf8');
    const desc = (txt.match(/^description:\s*(.*)$/m) || [])[1] || '';
    const fmt = /16:9|yatay|landscape/i.test(desc) && !/9:16/.test(desc) ? '16:9' : '9:16';
    return { id: 'skill-' + slugify(n), auto: true, name: { en: n, tr: n }, description: { en: desc.slice(0, 200), tr: desc.slice(0, 200) },
      skill: n, skillPath: path.join(SKILLS, n), installed: true, format: fmt, tags: ['local skill'], preview: {}, order: 80, hasImage: false, hasVideo: false };
  });
}
export const getStyle = (id, o) => listStyles(o).find(s => s.id === id) || null;

/** Preview video path: "skill:<rel>" inside the style's skill, or a file in the style folder. */
export function previewVideo(style, skillOverride) {
  const v = style.preview?.video; if (!v) return null;
  const p = v.startsWith('skill:') ? path.join(skillDir(style, skillOverride) || '', v.slice(6)) : path.join(STYLES_DIR, style.id, v);
  return fs.existsSync(p) ? p : null;
}

export function createStyle({ name, description, skill, repo, prompt, tags }) {
  const id = slugify(name);
  const dir = path.join(STYLES_DIR, id);
  if (fs.existsSync(dir)) throw new Error('A style with this name already exists.');
  fs.mkdirSync(dir, { recursive: true });
  const style = {
    id, name: { en: name, tr: name }, description: { en: description || '', tr: description || '' },
    skill: skill || '', repo: repo || '', preview: {}, tags: tags || [], prompt: prompt || '', order: 60,
  };
  fs.writeFileSync(path.join(dir, 'style.json'), JSON.stringify(style, null, 2));
  return style;
}

export function savePreview(id, kind, name, buf) {
  const dir = path.join(STYLES_DIR, id);
  const f = path.join(dir, 'style.json');
  const s = JSON.parse(fs.readFileSync(f, 'utf8'));
  const ext = (path.extname(name) || (kind === 'video' ? '.mp4' : '.jpg')).toLowerCase();
  const file = (kind === 'video' ? 'preview' : 'poster') + ext;
  fs.writeFileSync(path.join(dir, file), buf);
  s.preview = { ...(s.preview || {}), [kind === 'video' ? 'video' : 'image']: file };
  fs.writeFileSync(f, JSON.stringify(s, null, 2));
}

export function deleteStyle(id) {
  if (id === 'yumurta-kafa') throw new Error('The built-in style cannot be deleted.');
  fs.rmSync(path.join(STYLES_DIR, slugify(id)), { recursive: true, force: true });
}
