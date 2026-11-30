// texts.mjs — platform kuralları, diller, SEO açıklama/hashtag istemi ve Claude yoksa şablon yedeği.

export const LANGS = {
  en: 'English', tr: 'Türkçe', ar: 'العربية', de: 'Deutsch', fr: 'Français', es: 'Español',
  id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', ur: 'اردو', fa: 'فارسی', ru: 'Русский',
  az: 'Azərbaycanca', pt: 'Português', hi: 'हिन्दी', bn: 'বাংলা', it: 'Italiano', nl: 'Nederlands',
};

// SEO / keşfet kuralları (2026 pratikleri): başlık uzunluğu, hashtag sayısı, ton.
export const PLATFORMS = {
  youtube:   { name: 'YouTube Shorts',  title: 100, desc: 5000, tags: [3, 5],   note: 'Başlık ilk 40 karakterde merak + ana anahtar kelime; sonda #Shorts. Açıklamanın ilk 2 satırı aramada görünür: anahtar kelimeleri oraya koy. İlk 3 hashtag başlığın üstünde görünür.' },
  instagram: { name: 'Instagram Reels', title: 0,   desc: 2200, tags: [5, 10],  note: 'İlk satır kanca (125 karakterde kesilir). Anahtar kelimeler metnin içinde de geçsin (Instagram artık caption SEO\'su kullanıyor). Kaydet/paylaş çağrısı. Kapak yazısı 2-4 kelime.' },
  tiktok:    { name: 'TikTok',          title: 0,   desc: 4000, tags: [3, 6],   note: 'İlk cümle aranabilir anahtar kelime içersin (TikTok arama). Kısa, merak uyandıran; geniş + niş hashtag karışımı.' },
  facebook:  { name: 'Facebook Reels',  title: 0,   desc: 2200, tags: [3, 5],   note: 'Sohbet başlatan soru ile bitir; az hashtag.' },
  x:         { name: 'X (Twitter)',     title: 0,   desc: 280,  tags: [1, 2],   note: 'Toplam 280 karakteri geçme (link 23 sayılır). 1-2 hashtag.' },
  linkedin:  { name: 'LinkedIn',        title: 0,   desc: 3000, tags: [3, 5],   note: 'Profesyonel ton, ders/çıkarım vurgusu; 3-5 hashtag sonda.' },
};

const DEFAULT_STYLE = { name: { tr: 'Yumurta kafa', en: 'Egg-head' }, description: { tr: 'Düz beyaz yumurta kafalı karakterler, doygun 3B dünya, tek kelimelik altyazılar' }, format: '9:16',
  cover: { prompt: 'flat pure-white egg-shaped cartoon heads with a heavy plum outline in a saturated painted 3D world, one visible warm light source' } };
const orient = st => (st.format === '16:9' ? 'Horizontal 16:9 YouTube thumbnail' : 'Vertical 9:16 YouTube Shorts / Reels cover');

export function buildTextPrompt(job, style = DEFAULT_STYLE) {
  const st = style || DEFAULT_STYLE;
  const langs = job.langs.map(l => `${l} (${LANGS[l] || l})`).join(', ');
  const plats = job.platforms.map(p => `- ${p}: ${PLATFORMS[p].name}. Açıklama en fazla ${PLATFORMS[p].desc} karakter, ${PLATFORMS[p].tags[0]}-${PLATFORMS[p].tags[1]} hashtag. ${PLATFORMS[p].note}`).join('\n');
  return `Sen bir sosyal medya SEO uzmanısın. "${st.name?.tr || st.name?.en}" stilinde (${st.description?.tr || st.description?.en || ''}) ${job.duration || 45} sn ${st.format === '16:9' ? 'yatay (16:9)' : 'dikey (9:16)'} bir hikâye videosu için paylaşım metinleri hazırla.

KONU / HİKÂYE:
${job.topic}
${job.ref ? `\nREFERANS KAYNAK (stil/konu için incele, adını metinlerde ANMA): ${job.ref}` : ''}
${job.notes ? `\nEK NOTLAR: ${job.notes}` : ''}
${job.cta ? `\nHER AÇIKLAMAYA EKLENECEK ÇAĞRI/LİNK: ${job.cta}` : ''}

DİLLER: ${langs}
PLATFORMLAR:
${plats}

KURALLAR:
- Gerekirse WebSearch ile bu konu ve her dil için GÜNCEL, gerçekten kullanılan hashtagleri araştır (çok genel + orta + niş karışımı). Yasaklı/spam hashtag kullanma.
- Her dil için metni o dilde ana dili gibi yaz (çeviri kokmasın); hashtagleri de o dilin kitlesine göre seç. Türkçe hashtaglerde Türkçe karakter kullanılabilir.
- Hashtagleri açıklama metninin SONUNA da ekle (description alanı hashtagleri içersin) ve ayrıca "hashtags" dizisinde ver.
- Dini/tarihî konularda kaynak satırı ekle (ör. "📖 Kaynak: ..."); peygamber yüzü tasvir edilmediyse bunu belirt. Doğrulanmamış rakam verme.
- Referans kanalın adını hiçbir yerde yazma.
- "coverText": kapak için 2-5 kelimelik çarpıcı yazı (o dilde).
- "coverPrompt": ChatGPT görsel üretimi için İNGİLİZCE ayrıntılı bir istem. Şununla başla: "${orient(st)} in this exact visual style: ${st.cover?.prompt || ''}." Sonra hikâyenin kilit anını, karakterleri ve nesneleri bu stilde anlat; ${st.format === '16:9' ? 'sol ya da sağ yarıda' : 'üst üçte birde'} büyük kalın başlık için boş alan bırak; yazı/logo koyma. Gerçek bir oyunun, markanın ya da filmin karakterini, logosunu kullanma (benzer ama özgün tasarla). Peygamber/sahabe varsa yüzsüz parlayan nur başlı çiz; Hz. Muhammed (s.a.v.) hiçbir şekilde çizilmez.

YALNIZCA şu şemada geçerli JSON döndür, başka hiçbir şey yazma:
{
  "summary": "tek cümle özet (tr)",
  "coverPrompt": "...",
  "texts": {
    "<dil>": {
      "coverText": "...",
      "<platform>": { "title": "(yalnızca youtube için, diğerlerinde boş)", "altTitles": ["..."], "description": "...hashtagler dahil...", "hashtags": ["#..."] }
    }
  }
}`;
}

// ---------- Claude yoksa: basit şablon (tr/en), sonra Claude ile iyileştirilebilir ----------
const STOP = new Set('ve ile bir bu şu o da de mi mı için gibi çok daha en ama ki ne the a an of and to in on for with is was are'.split(' '));
function words(topic) {
  return topic.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w.toLocaleLowerCase('tr')));
}
function tagify(w) { return '#' + w.replace(/\s+/g, ''); }
const BASE = {
  tr: { general: ['#keşfet', '#hikaye', '#animasyon', '#bunubiliyormuydun'], yt: '#Shorts', reels: '#reels', save: 'Kaydet ve sevdiklerinle paylaş 🤍', watch: 'Sonuna kadar izle 👀', ask: 'Sen olsan ne yapardın? Yorumlara yaz 👇' },
  en: { general: ['#story', '#animation', '#didyouknow', '#history'], yt: '#Shorts', reels: '#reels', save: 'Save it and share with someone 🤍', watch: 'Watch till the end 👀', ask: 'What would you have done? Tell us below 👇' },
};

export function templateTexts(job, style = DEFAULT_STYLE) {
  const st = style || DEFAULT_STYLE;
  const kw = words(job.topic).slice(0, 4);
  const head = (job.topic.split('\n')[0].split(/(?<=[^\s.!?]{4,}[.!?])\s/)[0] || job.topic).trim().slice(0, 80);
  const texts = {};
  for (const lang of job.langs) {
    const b = BASE[lang] || BASE.en;
    const own = kw.map(w => tagify(w.toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en')));
    const pool = [...own, ...b.general];
    const t = { coverText: head.replace(/[.!?:;,]+$/, '').split(/\s+/).slice(0, 5).join(' ') };
    for (const p of job.platforms) {
      const [, max] = PLATFORMS[p].tags;
      let tags = pool.slice(0, max);
      if (p === 'youtube') tags = [...tags.slice(0, max - 1), b.yt];
      if (p === 'instagram') tags = [...tags.slice(0, max - 1), b.reels];
      const body = p === 'x'
        ? `${head} ${tags.join(' ')}`.slice(0, 270)
        : [head + (lang === 'tr' ? '… ' : '… ') + b.watch, '', job.notes || '', job.cta || '', '', p === 'facebook' || p === 'linkedin' ? b.ask : b.save, '', tags.join(' ')]
            .filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
      t[p] = { title: p === 'youtube' ? `${head} ${b.yt}`.slice(0, 100) : '', altTitles: [], description: body, hashtags: tags };
    }
    texts[lang] = t;
  }
  return {
    summary: head,
    template: true,
    coverPrompt: `${orient(st)} in this exact visual style: ${st.cover?.prompt || ''}. Scene: ${job.topic.slice(0, 600)}. Leave ${st.format === '16:9' ? 'one side' : 'the top third'} clear for a big bold title; no text or logos. Do not copy characters or logos from any real game, brand or film.`,
    texts,
  };
}

/** Claude çıktısını doğrular, eksik alanları tamamlar, hashtagleri açıklamaya ekler. */
export function normalizeTexts(data, job) {
  data.texts ||= {};
  for (const lang of job.langs) {
    const t = data.texts[lang] ||= {};
    for (const p of job.platforms) {
      const e = t[p] ||= { title: '', altTitles: [], description: '', hashtags: [] };
      e.hashtags = (e.hashtags || []).map(h => (h.startsWith('#') ? h : '#' + h).replace(/\s+/g, ''));
      e.altTitles ||= [];
      if (e.hashtags.length && !e.hashtags.every(h => e.description.includes(h))) {
        const missing = e.hashtags.filter(h => !e.description.includes(h));
        e.description = (e.description.trim() + '\n\n' + missing.join(' ')).trim();
      }
      if (p === 'x' && e.description.length > 280) e.description = e.description.slice(0, 279) + '…';
    }
  }
  return data;
}
