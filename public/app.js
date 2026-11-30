import { t, getLang, setLang, UI_LANGS, RTL } from './i18n.js';
import { drawCover } from './cover.js';
import { icon, paint } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const S = { status: null, jobs: [], styles: [], setup: null, job: null, tab: 'texts', sig: {}, dirtyTexts: false, textLang: null, shareLang: null,
  form: null, cover: { fmt: 'v', bg: null, bgName: '', accent: '#ffb347', brand: true, text: '' } };
const PICON = { youtube: ['YT', '#ff0033'], instagram: ['IG', 'linear-gradient(135deg,#feda75,#d62976,#4f5bd5)'], tiktok: ['TT', '#111'], facebook: ['FB', '#1877f2'], x: ['X', '#000'], linkedin: ['in', '#0a66c2'] };
const STAGES = ['basladi', 'arastirma', 'senaryo', 'ses', 'sahne', 'kareler', 'kontrol', 'ses-miksi', 'final', 'bitti'];
const MCOLOR = m => /opus/i.test(m) ? '#8b5cf6' : /sonnet/i.test(m) ? '#38bdf8' : /haiku/i.test(m) ? '#34d399' : /fable/i.test(m) ? '#f59e0b' : '#94a3b8';
const DUR = [30, 35, 40, 45, 50, 55, 60, 65];

async function api(p, opt = {}) {
  const isBlob = opt.body instanceof Blob;
  const r = await fetch(p, { ...opt, headers: opt.body && !isBlob ? { 'Content-Type': 'application/json' } : {}, body: opt.body && !isBlob && typeof opt.body !== 'string' ? JSON.stringify(opt.body) : opt.body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && r.status !== 202) throw new Error(j.error || r.statusText);
  return j;
}
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); }
async function copy(text) { await navigator.clipboard.writeText(text); toast('✓ ' + t('copied')); }
const main = html => { $('#main').innerHTML = html; paint($('#main')); };
const pi = p => `<span class="pi" style="background:${PICON[p][1]}">${PICON[p][0]}</span>`;
const modelLabel = id => S.status.models.choices.find(c => c.id === id)?.label || id;
const mtag = m => `<span class="mtag" style="background:${MCOLOR(m)}22;color:${MCOLOR(m)}">${esc(modelLabel(m))}</span>`;

// ---------------- kabuk ----------------
function applyI18n() {
  document.documentElement.lang = getLang();
  document.documentElement.dir = RTL.has(getLang()) ? 'rtl' : 'ltr';
  $$('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  $$('[data-iph]').forEach(el => { el.placeholder = t(el.dataset.iph); });
  $('#langCode').textContent = getLang().toUpperCase();
}
function setTheme(th) {
  document.documentElement.dataset.theme = th; localStorage.setItem('theme', th);
  $('#themeIc').dataset.ic = { light: 'sun', dark: 'moon', turk: 'crescent' }[th]; $('#themeIc').innerHTML = ''; paint($('#themeDd'));
  $$('[data-theme-btn]').forEach(b => b.classList.toggle('on', b.dataset.themeBtn === th));
}
function renderHealth() {
  const s = S.status; if (!s) return;
  const it = (ok, name) => `<span title="${esc(name)}"><i class="${ok ? 'ok' : ''}"></i>${esc(name)}</span>`;
  $('#health').innerHTML = it(s.claude, 'Claude') + it(s.chrome, 'Chrome') + it(s.skill, 'Skill') + it(s.ffmpeg, 'ffmpeg');
}
async function loadStatus() { S.status = await api('/api/status'); renderHealth(); }
const dotCls = j => j.stage === 'bitti' ? 'done' : j.stage === 'bekliyor' ? '' : 'run';
async function loadJobs() {
  S.jobs = await api('/api/jobs');
  $('#projCount').textContent = S.jobs.length || '';
  const q = ($('#search').value || '').toLocaleLowerCase(getLang());
  const list = S.jobs.filter(j => !q || j.title.toLocaleLowerCase(getLang()).includes(q)).slice(0, 8);
  $('#jobList').innerHTML = list.map(j => `<li><a href="#job=${j.id}" class="${S.job?.id === j.id ? 'on' : ''}"><span class="pdot ${dotCls(j)}"></span><span>${esc(j.title)}</span></a></li>`).join('');
}
function setNav(k) { $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === k)); $('.side').classList.remove('open'); }

// açılır menüler: tıkla aç/kapat, dışarı tıklayınca kapan
document.addEventListener('click', e => {
  const tog = e.target.closest('.dd > button, .sel > button');
  $$('.dd.open, .sel.open').forEach(d => { if (!d.contains(e.target) || (tog && d !== tog.parentElement)) d.classList.remove('open'); });
  if (tog && !tog.disabled) tog.parentElement.classList.toggle('open');
});

// çoklu seçim
function multiSel(name, ic, label, dict, selected, { search = false } = {}) {
  return `<div class="sel" data-multi="${name}">
    <button type="button">${icon(ic)}<span class="lbl"><small>${esc(label)}</small><b data-sum></b></span>${icon('chev', 'chev')}</button>
    <div class="pop">
      ${search ? `<input type="search" class="pop-search" placeholder="${esc(t('searchLang'))}">` : ''}
      ${Object.entries(dict).map(([k, v]) => `<label class="opt" data-txt="${esc(String(v).replace(/<[^>]+>/g, '').toLowerCase())} ${k}" data-name="${esc(String(v).replace(/<span class="pi"[^>]*>.*?<\/span>/, '').replace(/<[^>]+>/g, '').trim())}"><input type="checkbox" value="${k}" ${selected.includes(k) ? 'checked' : ''}>${v}${search ? `<span class="r">${k.toUpperCase()}</span>` : ''}</label>`).join('')}
      <div class="pop-foot"><button type="button" data-all>${esc(t('all'))}</button><button type="button" data-none>${esc(t('none'))}</button></div>
    </div></div>`;
}
function bindMulti(root, onChange) {
  $$('[data-multi]', root).forEach(el => {
    const sum = () => {
      const v = $$('input[type=checkbox]:checked', el).map(i => i.closest('label').dataset.name);
      $('[data-sum]', el).textContent = v.length ? (v.length > 2 ? `${v.slice(0, 2).join(', ')} +${v.length - 2}` : v.join(', ')) : '—';
      onChange?.();
    };
    $$('input[type=checkbox]', el).forEach(i => i.onchange = sum);
    $('[data-all]', el).onclick = () => { $$('label.opt', el).forEach(l => { if (!l.hidden) l.querySelector('input').checked = true; }); sum(); };
    $('[data-none]', el).onclick = () => { $$('input[type=checkbox]', el).forEach(i => i.checked = false); sum(); };
    const s = $('.pop-search', el);
    if (s) s.oninput = () => $$('label.opt', el).forEach(l => { l.hidden = !l.dataset.txt.includes(s.value.toLowerCase()); });
    sum();
  });
}
const multiVals = name => $$(`[data-multi="${name}"] input[type=checkbox]:checked`).map(i => i.value);
function singleSel(name, ic, label, opts, val) {
  return `<div class="sel" data-single="${name}" data-value="${esc(val)}"><button type="button">${icon(ic)}<span class="lbl"><small>${esc(label)}</small><b data-sum>${esc(opts.find(o => o[0] == val)?.[1] ?? val)}</b></span>${icon('chev', 'chev')}</button>
    <div class="pop">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" class="${v == val ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`;
}
function bindSingle(root, onChange) {
  $$('[data-single]', root).forEach(el => $$('.pop > button', el).forEach(b => b.onclick = () => {
    el.dataset.value = b.dataset.v; $('[data-sum]', el).textContent = b.textContent;
    $$('.pop > button', el).forEach(x => x.classList.toggle('on', x === b)); el.classList.remove('open'); onChange?.(b.dataset.v);
  }));
}

const HERO_ART = `<div class="hero-art"><span class="ring"></span><span class="orb"></span>
  <svg class="egg" viewBox="0 0 160 140"><path d="M82 8c30 0 68 24 68 66 0 40-30 62-70 62S8 114 8 74C8 34 50 8 82 8z" fill="#2a1a2c"/><path d="M82 5c30 0 66 24 66 64 0 38-29 58-68 58S10 109 10 71C10 33 50 5 82 5z" fill="#fff"/><path d="M58 67a9 9 0 0 0 18 0zM96 67a9 9 0 0 0 18 0z" fill="#2a1a2c"/><path d="M54 67q11-4 24 0M92 67q11-4 24 0M58 51q10-6 20-2M96 49q10-4 20 2M76 95q12 8 26-2" stroke="#2a1a2c" stroke-width="4" fill="none" stroke-linecap="round"/></svg>
  <span class="chip a">${icon('wave')}</span><span class="chip b">T</span></div>`;

// ---------------- stiller ----------------
const L = o => (o && (o[getLang()] || o.en || o.tr)) || '';
const fmtLabel = id => (S.styles.find(s => s.id === id)?.format === '16:9') ? t('fmtH') : t('fmtV');
function styleCards(sel) {
  return S.styles.map(st => `<div class="style-card ${st.id === sel ? 'on' : ''}" data-style="${esc(st.id)}" role="button" tabindex="0">
      <div class="thumb">${st.hasImage ? `<img src="/api/styles/${st.id}/poster" alt="" loading="lazy">` : `<div class="noimg">${icon('image')}</div>`}
        ${st.hasVideo ? `<button class="play" data-play="${esc(st.id)}" title="${esc(t('watchSample'))}" aria-label="${esc(t('watchSample'))}">${icon('play')}</button>` : ''}
        ${st.id === sel ? `<span class="chk">${icon('check')}</span>` : ''}</div>
      <div class="meta"><b>${esc(L(st.name))}</b>${st.installed ? '' : `<span class="opt-tag">${esc(t('notInstalled'))}</span>`}<p>${esc(L(st.description))}</p></div>
    </div>`).join('') + `<button class="style-card add" id="addStyle">${icon('plus')}<b>${esc(t('addStyle'))}</b></button>`;
}
function bindStyleCards(f) {
  $$('[data-style]').forEach(c => c.onclick = e => {
    if (e.target.closest('[data-play]')) return;
    f.style = c.dataset.style; $('#styleGrid').innerHTML = styleCards(f.style); paint($('#styleGrid')); bindStyleCards(f);
    if ($('#fmtVal')) $('#fmtVal').textContent = fmtLabel(f.style);
  });
  $$('[data-play]').forEach(b => b.onclick = e => { e.stopPropagation(); const st = S.styles.find(x => x.id === b.dataset.play); openVideo(`/api/styles/${st.id}/video`, L(st.name)); });
  $('#addStyle') && ($('#addStyle').onclick = () => openStyleDialog(f));
}
function openVideo(src, title) {
  const d = $('#videoDlg'); $('#videoTitle').textContent = title; const v = $('#videoEl');
  d.classList.remove('wide'); v.onloadedmetadata = () => d.classList.toggle('wide', v.videoWidth > v.videoHeight); v.src = src;
  d.onclose = () => { v.pause(); v.removeAttribute('src'); v.load(); };
  d.showModal(); v.play().catch(() => {});
}
function openStyleDialog(f) {
  const d = $('#styleDlg');
  d.innerHTML = `<div class="dlg-ic">${icon('sparkle')}</div><h3>${esc(t('addStyleTitle'))}</h3><p class="small">${esc(t('addStyleSub'))}</p>
    <div class="stack">
      <label class="fld">${esc(t('styleName'))} *<input type="text" id="nsName" placeholder="Anime / Pixel art / Paper cut…"></label>
      <label class="fld">${esc(t('styleDesc'))}<input type="text" id="nsDesc"></label>
      <div class="grid2"><label class="fld">${esc(t('styleSkill'))}<input type="text" id="nsSkill" placeholder="my-style-skill"></label>
      <label class="fld">${esc(t('styleRepo'))}<input type="url" id="nsRepo" placeholder="https://github.com/…"></label></div>
      <label class="fld">${esc(t('stylePrompt'))}<textarea id="nsPrompt" rows="2"></textarea></label>
      <div class="grid2"><label class="fld">${esc(t('posterImg'))}<input type="file" id="nsImg" accept="image/*"></label>
      <label class="fld">${esc(t('previewVid'))}<input type="file" id="nsVid" accept="video/*"></label></div>
      <div class="row end"><button class="btn ghost" id="nsCancel">${esc(t('cancel'))}</button><button class="btn primary" id="nsCreate">${icon('plus')} ${esc(t('create2'))}</button></div>
    </div>`;
  paint(d); d.showModal();
  $('#nsCancel').onclick = () => d.close();
  $('#nsCreate').onclick = async () => {
    const name = $('#nsName').value.trim(); if (!name) return $('#nsName').classList.add('invalid');
    try {
      const st = await api('/api/styles', { method: 'POST', body: { name, description: $('#nsDesc').value, skill: $('#nsSkill').value.trim(), repo: $('#nsRepo').value.trim(), prompt: $('#nsPrompt').value } });
      for (const [inp, kind] of [['#nsImg', 'image'], ['#nsVid', 'video']]) { const file = $(inp).files[0]; if (file) await api(`/api/styles/${st.id}/upload?kind=${kind}&name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file }); }
      await loadStyles(); f.style = st.id; d.close(); renderNew(); toast('✓ ' + name);
    } catch (e) { toast(e.message); }
  };
}
async function loadStyles() { S.styles = await api('/api/styles').catch(() => []); }

const jobStyle = () => S.styles.find(x => x.id === (S.job?.style || 'yumurta-kafa'));

// ---------------- kurulum ----------------
async function loadSetup() {
  S.setup = await api('/api/setup').catch(() => null);
  $('#setupDot').hidden = !S.setup || S.setup.ready;
  return S.setup;
}
const setupLogs = {};
async function renderSetup() {
  S.job = null; setNav('setup');
  const su = await loadSetup(); if (!su) return;
  const name = it => it.id.startsWith('skill:') ? [`${t('items.skill')[0]}: ${L(it.name)}`, t('items.skill')[1]] : t('items.' + it.id);
  const req = su.items.filter(i => i.required), done = req.filter(i => i.ok).length;
  const action = it => {
    if (it.ok && it.id !== 'claudeAuth') return '';
    const m = it.install?.mode;
    if (it.id === 'claudeAuth') return `<button class="btn sm" data-test>${icon('refresh')} ${esc(t('testConn'))}</button>${!it.ok ? `<button class="btn primary sm" data-inst="claudeAuth">${icon('user')} ${esc(t('signIn'))}</button>` : ''}`;
    if (it.running) return `<button class="btn sm" disabled><span class="spin"></span> ${esc(t('installing'))}</button>`;
    if (m === 'link') return `<a class="btn primary sm" href="${esc(it.install.url)}" target="_blank" rel="noopener">${icon('download')} ${esc(t('openDownload'))}</a>`;
    if (m === 'auto' || m === 'terminal') return `<button class="btn primary sm" data-inst="${esc(it.id)}">${icon('download')} ${esc(t('install'))}</button>`;
    return '';
  };
  main(`<section class="hero compact"><h1>${esc(t('setupTitle'))}</h1><p>${esc(t('setupSub'))}</p></section>
    <section class="card"><div class="row" style="margin-bottom:18px">
        <div class="ring-prog small-ring" style="--p:${Math.round(done / req.length * 100)}"><span>${done}/${req.length}</span></div>
        <div><h3>${esc(su.ready ? t('setupReady') : t('setupNotReady'))}</h3></div><div class="spacer"></div>
        <button class="btn sm" id="recheck">${icon('refresh')} ${esc(t('recheck'))}</button>
        ${su.items.some(i => !i.ok && i.install?.mode === 'auto') ? `<button class="btn primary sm" id="instAll">${icon('download')} ${esc(t('installAll'))}</button>` : ''}
      </div>
      <div class="setup-list">${su.items.map(it => { const [n, d] = name(it); const st = it.id === 'claudeAuth' && it.state === 'testing' ? 'run' : it.ok ? 'ok' : it.required ? 'bad' : 'warn'; return `
        <div class="setup-item ${st}" data-item="${esc(it.id)}">
          <span class="st">${st === 'run' ? '<span class="spin"></span>' : icon(it.ok ? 'check' : it.required ? 'x' : 'alert')}</span>
          <div class="txt"><b>${esc(n)}</b> <span class="opt-tag">${esc(it.required ? t('required2') : t('optional2'))}</span><p>${esc(d)}${it.detail ? ` · <code>${esc(it.detail)}</code>` : ''}</p>
            <pre class="log" ${setupLogs[it.id] ? '' : 'hidden'}>${esc((setupLogs[it.id] || []).slice(-14).join('\n'))}</pre></div>
          <div class="row">${action(it)}</div>
        </div>`; }).join('')}</div>
    </section>`);
  $('#recheck').onclick = renderSetup;
  $('#instAll') && ($('#instAll').onclick = async () => { await api('/api/setup/install-all', { method: 'POST', body: {} }); setTimeout(renderSetup, 400); });
  $$('[data-test]').forEach(b => b.onclick = async () => { b.disabled = true; b.innerHTML = '<span class="spin"></span>'; await api('/api/setup/test', { method: 'POST', body: {} }); renderSetup(); });
  $$('[data-inst]').forEach(b => b.onclick = async () => {
    const r = await api('/api/setup/install', { method: 'POST', body: { id: b.dataset.inst } });
    if (r.mode === 'terminal') toast(r.manual ? r.command : t('terminalOpened'));
    if (r.mode === 'link') window.open(r.url, '_blank');
    setTimeout(renderSetup, 300);
  });
  localStorage.setItem('setupSeen', '1');
  if (su.items.find(i => i.id === 'claudeAuth')?.state === 'unknown' && su.items.find(i => i.id === 'claude')?.ok && !renderSetup.tested) {
    renderSetup.tested = true; api('/api/setup/test', { method: 'POST', body: {} }).then(() => location.hash === '#setup' && renderSetup());
    setTimeout(() => location.hash === '#setup' && renderSetup(), 300);
  }
}
function onSetupEvent(e) {
  (setupLogs[e.id] ||= []).push(e.line);
  const box = $(`[data-item="${CSS.escape(e.id)}"] .log`);
  if (box) { box.hidden = false; box.textContent = setupLogs[e.id].slice(-14).join('\n'); box.scrollTop = box.scrollHeight; }
  if (e.done) { toast((e.ok ? '✓ ' : '✗ ') + e.id); if (location.hash === '#setup') renderSetup(); else loadSetup(); }
}

// ---------------- yeni video ----------------
function renderNew() {
  S.job = null; setNav('new');
  const s = S.status, f = S.form ||= { voice: { source: s.config.voiceSource || 'elevenlabs', name: s.config.voiceName || '', method: s.elevenKey ? 'api' : 'chrome' }, style: 'yumurta-kafa', mode: 'topic', topic: '', ref: '', platforms: ['youtube', 'instagram', 'tiktok'], langs: getLang() === 'en' ? ['en', 'tr'] : [getLang(), 'en'].filter((v, i, a) => a.indexOf(v) === i), videoLangs: [getLang()], duration: 45, notes: '', cta: s.config.cta || '' };
  const modes = [['topic', 'wand', t('modeTopic')], ['link', 'link', t('modeLink')], ['repo', 'github', t('modeRepo')]];
  const plats = Object.fromEntries(Object.entries(s.platforms).map(([k, v]) => [k, `${pi(k)} ${esc(v)}`]));
  main(`
    <section class="hero">${HERO_ART}<h1>${esc(t('heroTitle'))}</h1><p>${esc(t('heroSub'))}</p>
      <button class="btn white" id="heroGo">${icon('sparkle')} ${esc(t('heroCta'))} ${icon('arrow')}</button></section>
    ${S.setup && !S.setup.ready ? `<div class="note warn row">${icon('alert')} <b>${esc(t('setupBanner'))}</b><div class="spacer"></div><a class="btn sm" href="#setup">${icon('wrench')} ${esc(t('openSetup'))}</a></div>` : ''}
    <section class="card"><div class="sec"><span class="n">${icon('sparkle')}</span>
      <div class="h"><h3>${esc(t('styleStep'))}</h3><p>${esc(t('styleSub'))}</p></div>
      <div class="b"><div class="styles" id="styleGrid">${styleCards(f.style)}</div></div></div></section>
    <div class="pills" role="tablist">${modes.map(([k, ic, l]) => `<button class="pill ${f.mode === k ? 'on' : ''}" data-mode="${k}">${icon(ic)}${esc(l)}</button>`).join('')}</div>
    <section class="card" id="form">
      ${f.mode !== 'topic' ? `<div class="sec"><span class="n">${icon(f.mode === 'repo' ? 'github' : 'link')}</span>
        <div class="h"><h3>${esc(f.mode === 'repo' ? t('refStepRepo') : t('refStepLink'))}</h3><span class="opt-tag">${esc(t('optional'))}</span><p>${esc(t('refSub'))}</p></div>
        <div class="b"><input type="url" id="ref" value="${esc(f.ref)}" placeholder="${f.mode === 'repo' ? 'https://github.com/kullanici/repo' : 'https://youtube.com/shorts/…'}"></div></div>` : ''}
      <div class="sec"><span class="n">1</span>
        <div class="h"><h3>${esc(t('storyStep'))}</h3><span class="req">${esc(t('required'))}</span><span class="count"><b id="cnt">${f.topic.length}</b> / 2000</span><p>${esc(t('storySub'))}</p></div>
        <div class="b"><textarea id="topic" rows="4" maxlength="2000" placeholder="${esc(t('topicPh'))}">${esc(f.topic)}</textarea></div></div>
      <div class="sec"><span class="n">2</span>
        <div class="h"><h3>${esc(t('setStep'))}</h3><p>${esc(t('setSub'))}</p></div>
        <div class="b">
          <div class="selects">
            ${singleSel('duration', 'clock', t('duration'), DUR.map(d => [d, `${d} ${t('sec')}`]), f.duration)}
            <div class="sel"><button type="button" disabled style="cursor:default">${icon('phone')}<span class="lbl"><small>${esc(t('fmt'))}</small><b id="fmtVal">${esc(fmtLabel(f.style))}</b></span></button></div>
            ${multiSel('videoLangs', 'mic', t('videoLangsShort'), s.langs, f.videoLangs, { search: true })}
            ${multiSel('langs', 'globe', t('textLangsShort'), s.langs, f.langs, { search: true })}
            ${multiSel('platforms', 'share', t('platformsShort'), plats, f.platforms)}
          </div>
          <div class="voice-box">
            <div class="row" style="gap:12px"><span class="vlabel">${icon('mic')} ${esc(t('voiceSrc'))}</span>
              <div class="seg" id="vsrc">${[['elevenlabs', t('vsEleven')], ['file', t('vsFile')], ['auto', t('vsAuto')]].map(([k, l]) => `<button type="button" data-vs="${k}" class="${f.voice.source === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>
            <div id="vsBody"></div>
          </div>
          <label class="switch" style="margin-top:16px"><input type="checkbox" id="autoStart" ${f.autoStart !== false ? 'checked' : ''}><span class="tg"></span><span>${esc(t('autoStart'))} <span class="small muted">— ${esc(t('autoStartHint'))}</span></span></label>
          <details class="adv" ${f.mode === 'topic' && (f.ref || f.notes) ? 'open' : ''}><summary>${icon('gear')}${esc(t('adv'))}${icon('chev', 'chev')}</summary>
            <div class="adv-body">
              ${f.mode === 'topic' ? `<label class="fld full">${esc(t('refLabel'))} (${esc(t('optional'))})<input type="url" id="ref" value="${esc(f.ref)}" placeholder="https://github.com/…  ·  https://youtube.com/shorts/…"></label>` : ''}
              <label class="fld">${esc(t('notes'))}<textarea id="notes" rows="3" placeholder="${esc(t('notesPh'))}">${esc(f.notes)}</textarea></label>
              <label class="fld">${esc(t('cta'))}<textarea id="cta" rows="3" placeholder="${esc(t('ctaPh'))}">${esc(f.cta)}</textarea></label>
            </div></details>
        </div></div>
    </section>
    <div class="actions">
      <button class="btn" id="resetBtn">${icon('refresh')} ${esc(t('reset'))}</button><div class="spacer"></div>
      <button class="btn primary xl" id="createBtn">${icon('play')} ${esc(t('createVideo'))}</button>
    </div>`);
  const save = () => {
    f.topic = $('#topic').value; f.ref = $('#ref')?.value ?? f.ref; f.notes = $('#notes').value; f.cta = $('#cta').value;
    f.platforms = multiVals('platforms'); f.langs = multiVals('langs'); f.videoLangs = multiVals('videoLangs');
    f.duration = Number($('[data-single="duration"]').dataset.value || f.duration);
  };
  bindMulti($('#main'), save); bindSingle($('#main'), save); bindStyleCards(f);
  const vsBody = () => {
    const v = f.voice, b = $('#vsBody');
    v.method ||= S.status.elevenKey ? 'api' : 'chrome';
    b.innerHTML = v.source === 'elevenlabs' ? `<div class="row" style="gap:10px;flex-wrap:wrap"><div class="seg" id="vmeth"><button type="button" data-vm="api" class="${v.method === 'api' ? 'on' : ''}">API</button><button type="button" data-vm="chrome" class="${v.method === 'chrome' ? 'on' : ''}">Chrome</button></div>
        <input type="text" id="vname" value="${esc(v.name)}" placeholder="${esc(t('vsNamePh'))}" style="flex:1;min-width:200px">
        <button type="button" class="btn sm" id="vclone">${icon('mic')} ${esc(t('vsClone'))}</button></div>
        <p class="small muted">${esc(v.method === 'api' ? (S.status.elevenKey ? t('vsApiHint') : t('vsApiNoKey')) : t('vsElevenHint'))}</p><p class="small muted" style="margin:0">${esc(t('vsCloneHint'))}</p>`
      : v.source === 'file' ? `<label class="btn sm">${icon('upload')} ${esc(t('vsPick'))}<input type="file" id="vfile" accept="audio/*" hidden></label> <span class="small muted" id="vfname">${esc(f.voiceFile?.name || t('vsNoFile'))}</span><p class="small muted">${esc(t('vsFileHint'))}</p>`
      : `<p class="small muted">${esc(t('vsAutoHint'))}</p>`;
    paint(b);
    $('#vname') && ($('#vname').oninput = e => { v.name = e.target.value; });
    $$('[data-vm]').forEach(x => x.onclick = () => { v.method = x.dataset.vm; vsBody(); });
    $('#vclone') && ($('#vclone').onclick = () => api('/api/browser', { method: 'POST', body: { action: 'open', url: 'https://elevenlabs.io/app/voice-lab' } }).then(() => toast(t('vsCloneOpened'))).catch(e => toast(e.message)));
    $('#vfile') && ($('#vfile').onchange = e => { f.voiceFile = e.target.files[0]; $('#vfname').textContent = f.voiceFile?.name || ''; });
  };
  $$('[data-vs]').forEach(x => x.onclick = () => { f.voice.source = x.dataset.vs; $$('[data-vs]').forEach(y => y.classList.toggle('on', y === x)); vsBody(); });
  vsBody();
  $('#topic').oninput = e => { $('#cnt').textContent = e.target.value.length; e.target.classList.remove('invalid'); save(); };
  $$('[data-mode]').forEach(b => b.onclick = () => { save(); f.mode = b.dataset.mode; renderNew(); setTimeout(() => $('#ref')?.focus(), 50); });
  $('#heroGo').onclick = () => { $('#form').scrollIntoView({ behavior: 'smooth' }); $('#topic').focus({ preventScroll: true }); };
  $('#resetBtn').onclick = () => { S.form = null; renderNew(); };
  $('#createBtn').onclick = async () => {
    save();
    if (f.topic.trim().length < 3) { $('#topic').classList.add('invalid'); $('#topic').focus(); return toast(t('topicRequired')); }
    const btn = $('#createBtn'); btn.disabled = true; btn.innerHTML = `<span class="spin"></span> ${esc(t('creating'))}`;
    try {
      if (f.voice.source === 'file' && !f.voiceFile) { btn.disabled = false; btn.innerHTML = `${icon('play')} ${esc(t('createVideo'))}`; return toast(t('vsNoFile')); }
      const job = await api('/api/jobs', { method: 'POST', body: { ...f, voiceFile: undefined, topic: f.topic.trim() } });
      if (f.voice.source === 'file' && f.voiceFile) await api(`/api/jobs/${job.id}/upload?kind=voice&name=${encodeURIComponent(f.voiceFile.name)}`, { method: 'POST', body: f.voiceFile });
      if (S.status.claude) api(`/api/jobs/${job.id}/texts`, { method: 'POST', body: { mode: 'claude' } }).catch(() => {});
      const auto = $('#autoStart')?.checked;
      if (auto && S.status.claude) { try { const r = await api(`/api/jobs/${job.id}/video`, { method: 'POST', body: {} }); if (r.manual) toast(r.command); } catch (e) { toast(e.message); } }
      S.form = null; location.hash = `job=${job.id}&tab=${auto ? 'video' : 'texts'}`;
    } catch (e) { toast(e.message); btn.disabled = false; btn.innerHTML = `${icon('play')} ${esc(t('createVideo'))}`; }
  };
}

// ---------------- projeler ----------------
function renderProjects() {
  S.job = null; setNav('projects');
  const q = ($('#search').value || '').toLocaleLowerCase(getLang());
  const list = S.jobs.filter(j => !q || j.title.toLocaleLowerCase(getLang()).includes(q));
  main(`<section class="hero compact"><h1>${esc(t('projectsTitle'))}</h1><p>${esc(t('projectsSub'))}</p></section>
    ${list.length ? `<div class="proj-grid">${list.map(j => `<a class="proj" href="#job=${j.id}">
      <div class="row"><span class="pdot ${dotCls(j)}"></span><span class="small muted">${new Date(j.createdAt).toLocaleDateString(getLang())}</span><div class="spacer"></div><span class="small muted">${esc(t('stage.' + j.stage))}</span></div>
      <h4>${esc(j.title)}</h4><div class="bar"><div style="width:${j.percent || 0}%"></div></div></a>`).join('')}</div>`
      : `<div class="empty">${esc(t('noProjects'))}<br><br><a class="btn primary" href="#new">${icon('sparkle')} ${esc(t('heroCta'))}</a></div>`}`);
}

// ---------------- proje (sekmeli) ----------------
const TABS = [['texts', 'hash', 'tabTexts'], ['cover', 'image', 'tabCover'], ['video', 'play', 'tabVideo'], ['share', 'rocket', 'tabShare'], ['models', 'cpu', 'tabModels'], ['info', 'text', 'tabInfo']];
function doneTabs() {
  const j = S.job, d = [];
  if (j.texts && !j.texts.template) d.push('texts');
  if (j.files.covers.length) d.push('cover');
  if (j.status.stage === 'bitti' || j.files.videos.length) d.push('video');
  if (j.share.history.length) d.push('share');
  return d;
}
async function openJob(id, tab) {
  if (!S.job || S.job.id !== id) {
    S.job = await api('/api/jobs/' + id);
    S.dirtyTexts = false; S.textLang = S.job.langs[0]; S.shareLang = null;
    S.cover = { ...S.cover, bg: null, bgName: '', fmt: S.job.format === '16:9' ? 'h' : 'v', text: S.job.texts?.texts?.[S.textLang]?.coverText || S.job.title };
  }
  S.tab = tab || 'texts';
  setNav('projects');
  const j = S.job, p = j.status.percent || 0;
  main(`
    <section class="hero compact"><div class="job-head">
      <div class="ring-prog" style="--p:${p}"><span>${p}%</span></div>
      <div><h1>${esc(j.title)}</h1><div class="meta"><span>${esc(t('stage.' + j.status.stage))}</span><span>·</span><span>${new Date(j.createdAt).toLocaleString(getLang())}</span><span>·</span><span>${j.platforms.map(x => S.status.platforms[x]).join(', ')}</span></div></div>
    </div></section>
    <section class="next" id="next"></section>
    <div class="pills" id="tabs"></div>
    <section class="card" id="tabBody"></section>`);
  renderTabs(); renderTab(); renderNext(); loadJobs();
}
const ago = ms => { const sec = Math.max(0, Math.round(ms / 1000)); return sec < 60 ? `${sec} ${t('secAgo')}` : `${Math.round(sec / 60)} ${t('minAgo')}`; };
function renderNext() {
  const el = $('#next'); if (!el || !S.job) return;
  const j = S.job, L2 = j.live, st = j.status || {};
  const steps = [['texts', !!(j.texts && !j.texts.template), j.textRun === 'running'], ['cover', j.files.covers.length > 0], ['video', st.stage === 'bitti' || j.files.videos.length > 0, !!(L2 && st.stage !== 'bitti')], ['share', j.share.history.length > 0]];
  const chk = steps.map(([k, done, run]) => `<span class="nx-step ${done ? 'done' : run ? 'run' : ''}">${done ? icon('check') : run ? '<span class="spin"></span>' : '<i class="nx-dot"></i>'}${esc(t('tab' + k[0].toUpperCase() + k.slice(1)))}</span>`).join('<span class="nx-line"></span>');
  let kind = 'todo', title, sub = '', btn = '';
  const idle = L2 && L2.started ? L2.now - L2.lastAt : null;
  if (st.stage === 'bitti' || (j.files.videos.length && !L2)) { kind = 'ok'; title = t('nxDone'); btn = `<a class="btn primary sm" href="#job=${j.id}&tab=share">${icon('rocket')} ${esc(t('tabShare'))}</a>`; }
  else if (L2 && L2.started && idle < 120000) { kind = 'live'; title = `${t('nxLive')} · ${st.percent || 0}%`; sub = `${t('lastActivity')}: ${ago(idle)}${L2.last ? ` · ${t('lastStep')}: ${L2.last}` : ''}`; }
  else if (L2 && L2.started) { kind = 'warn'; title = t('nxQuiet').replace('{t}', ago(idle)); sub = t('nxQuietHint'); btn = `<button class="btn sm" data-nx="restart">${icon('refresh')} ${esc(t('nxRestart'))}</button>`; }
  else if (L2 && !L2.started) { const w = L2.now - new Date(L2.startedAt).getTime(); kind = w < 120000 ? 'live' : 'warn'; title = w < 120000 ? t('nxOpening') : t('nxNoStart'); sub = t('nxOpeningHint'); if (w >= 120000) btn = `<button class="btn sm" data-nx="restart">${icon('refresh')} ${esc(t('nxRestart'))}</button>`; }
  else { title = t('nxStart'); sub = t('nxStartHint'); btn = `<button class="btn primary" data-nx="start" ${S.status.claude ? '' : 'disabled'}>${icon('play')} ${esc(t('nxStartBtn'))}</button>`; }
  const html = `<div class="nx ${kind}"><div class="nx-steps">${chk}</div><div class="nx-main"><span class="nx-ic">${kind === 'live' ? '<span class="pulse"></span>' : icon(kind === 'ok' ? 'check' : kind === 'warn' ? 'alert' : 'play')}</span><div class="nx-txt"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${btn}</div></div>`;
  if (el.dataset.sig === html) return;
  el.dataset.sig = html; el.innerHTML = html; paint(el);
  $$('[data-nx]', el).forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { const r = await api(`/api/jobs/${j.id}/video`, { method: 'POST', body: {} }); toast(r.manual ? r.command : r.planning ? t('planningToast') : t('terminalOpened2')); await refreshJob(); location.hash = `job=${j.id}&tab=video`; } catch (e) { toast(e.message); b.disabled = false; }
  });
}
function renderTabs() {
  const done = doneTabs();
  $('#tabs').innerHTML = TABS.map(([k, ic, l]) => `<a class="pill ${S.tab === k ? 'on' : ''}" href="#job=${S.job.id}&tab=${k}">${icon(ic)}${esc(t(l))}${done.includes(k) ? `<span class="badge">✓</span>` : ''}</a>`).join('');
}
function renderTab() {
  S.sig = {};
  ({ texts: renderTexts, cover: renderCoverBox, video: renderVideo, share: renderShare, models: renderJobModels, info: renderInfo })[S.tab]?.();
}
async function refreshJob() {
  if (!S.job) return;
  try { S.job = await api('/api/jobs/' + S.job.id); }
  catch (e) { if (/iş yok/.test(e.message)) { S.job = null; location.hash = 'new'; } return; }
  const j = S.job, set = (key, val, fn) => { const s = JSON.stringify(val); if (S.sig[key] !== undefined && S.sig[key] !== s) fn(); S.sig[key] = s; };
  set('tabs', doneTabs(), renderTabs);
  renderNext();
  const ring = $('.ring-prog'); if (ring) { ring.style.setProperty('--p', j.status.percent || 0); ring.firstElementChild.textContent = (j.status.percent || 0) + '%'; }
  if (S.tab === 'texts') set('texts', [j.texts, j.textRun], () => { if (!S.dirtyTexts) renderTexts(); });
  if (S.tab === 'cover') set('covers', j.files.covers, renderCoverThumbs);
  if (S.tab === 'video') set('video', [j.status, j.files.videos], renderVideo);
  if (S.tab === 'share') set('share', [j.files, j.share], renderShare);
}
const body = html => { $('#tabBody').innerHTML = html; paint($('#tabBody')); return $('#tabBody'); };
const head = (ic, title, sub, right = '') => `<div class="row" style="margin-bottom:20px;align-items:flex-start"><span class="dlg-ic" style="width:44px;height:44px;border-radius:13px">${icon(ic)}</span><div><h3 style="font-size:19px">${esc(title)}</h3><p class="muted small" style="margin:4px 0 0">${esc(sub)}</p></div><div class="spacer"></div>${right}</div>`;

// ---------- metinler ----------
function renderTexts() {
  const j = S.job, running = j.textRun === 'running', err = j.textRun?.error;
  const right = `<div class="row">${j.texts?.model ? mtag(j.texts.model) : ''}
    <button class="btn sm" id="genT" ${running ? 'disabled' : ''}>${esc(t('genTemplate'))}</button>
    <button class="btn primary sm" id="genC" ${running || !S.status.claude ? 'disabled' : ''}>${running ? '<span class="spin"></span>' : icon('sparkle')} ${esc(j.texts && !j.texts.template ? t('regenerate') : t('genClaude'))}</button></div>`;
  let html = head('hash', t('textsTitle'), t('textsSub'), right);
  if (running) html += `<div class="note" style="margin-bottom:14px"><span class="spin"></span> ${esc(t('generating'))}</div>`;
  if (err) html += `<div class="note err" style="margin-bottom:14px">${esc(err)}${j.textRun.login ? `<div class="row" style="margin-top:10px;color:var(--text)"><span>${esc(t('loginHint'))}</span><button class="btn tiny" id="loginBtn">🔑 ${esc(t('login'))}</button></div>` : ''}</div>`;
  if (!S.status.claude) html += `<div class="note warn" style="margin-bottom:14px">${esc(t('claudeMissing'))}</div>`;
  if (!j.texts) { body(html + (running ? '' : `<div class="empty">${esc(t('textsSub'))}</div>`)); return bindTextBtns(); }
  if (j.texts.template) html += `<div class="note warn" style="margin-bottom:14px">${esc(t('templateNote'))}</div>`;
  const langs = Object.keys(j.texts.texts || {});
  if (!langs.includes(S.textLang)) S.textLang = langs[0];
  const tx = j.texts.texts[S.textLang] || {};
  const lim = { youtube: 5000, instagram: 2200, tiktok: 4000, facebook: 2200, x: 280, linkedin: 3000 };
  html += `<div class="subtabs">${langs.map(l => `<button data-l="${l}" class="${l === S.textLang ? 'on' : ''}">${esc(S.status.langs[l] || l)}</button>`).join('')}<div class="spacer"></div><button id="saveT" style="color:var(--accent)">${icon('check')} ${esc(t('save'))}</button></div>
    <label class="fld" style="max-width:440px;margin-bottom:16px">${esc(t('coverText'))}<input type="text" data-f="coverText" value="${esc(tx.coverText || '')}"></label>
    <div class="plats">${j.platforms.map(p => { const e = tx[p] || {}; return `<div class="plat" data-p="${p}">
      <h4>${pi(p)}${esc(S.status.platforms[p])}<span class="spacer"></span><button class="btn tiny" data-copy="${p}">${icon('copy')} ${esc(t('copy'))}</button></h4>
      ${p === 'youtube' ? `<label class="fld">${esc(t('title'))}<input type="text" data-f="title" value="${esc(e.title || '')}" maxlength="100"></label>${e.altTitles?.length ? `<div class="small muted">${esc(t('altTitles'))}: ${e.altTitles.map(esc).join(' · ')}</div>` : ''}` : ''}
      <label class="fld">${esc(t('description'))}<textarea data-f="description" rows="8">${esc(e.description || '')}</textarea></label>
      <div class="counter ${(e.description || '').length > lim[p] ? 'over' : ''}"><span>${(e.description || '').length}</span> / ${lim[p]}</div>
      <div class="tags">${(e.hashtags || []).map(x => `<span>${esc(x)}</span>`).join('')}</div></div>`; }).join('')}</div>`;
  const b = body(html);
  $$('[data-l]', b).forEach(x => x.onclick = () => { S.textLang = x.dataset.l; renderTexts(); });
  $$('[data-f]', b).forEach(inp => inp.oninput = () => {
    const pl = inp.closest('[data-p]')?.dataset.p, T = j.texts.texts[S.textLang];
    if (pl) T[pl][inp.dataset.f] = inp.value; else T[inp.dataset.f] = inp.value;
    if (inp.dataset.f === 'description') { const c = inp.closest('.plat').querySelector('.counter'); c.firstElementChild.textContent = inp.value.length; c.classList.toggle('over', inp.value.length > lim[pl]); }
    S.dirtyTexts = true;
  });
  $$('[data-copy]', b).forEach(x => x.onclick = () => { const e = tx[x.dataset.copy]; copy([e.title, e.description].filter(Boolean).join('\n\n')); });
  bindTextBtns();
}
function bindTextBtns() {
  const j = S.job;
  $('#loginBtn') && ($('#loginBtn').onclick = async () => { const r = await api('/api/claude/login', { method: 'POST', body: {} }); toast(r.manual ? r.command : '🔑'); });
  $('#genC') && ($('#genC').onclick = async () => { S.dirtyTexts = false; await api(`/api/jobs/${j.id}/texts`, { method: 'POST', body: { mode: 'claude' } }); await refreshJob(); renderTexts(); });
  $('#genT') && ($('#genT').onclick = async () => { S.dirtyTexts = false; await api(`/api/jobs/${j.id}/texts`, { method: 'POST', body: { mode: 'template' } }); await refreshJob(); renderTexts(); });
  $('#saveT') && ($('#saveT').onclick = async () => { await api(`/api/jobs/${j.id}/texts`, { method: 'PUT', body: j.texts }); S.dirtyTexts = false; toast('✓ ' + t('saved')); });
}

// ---------- kapak ----------
function renderCoverBox() {
  const JS = jobStyle();
  const j = S.job, c = S.cover;
  const b = body(head('image', t('coverTitle'), t('coverSub').replace('{style}', L(JS?.name) || '')) + `
    <div class="cover-wrap">
      <div class="cover-stage"><canvas id="cv"></canvas></div>
      <div class="stack">
        <div class="row">
          <div class="seg" id="fmtSeg"><button data-fmt="v">9:16</button><button data-fmt="h">16:9</button></div>
          <label class="row small" style="gap:8px">${esc(t('accent'))}<input type="color" id="accent" value="${c.accent}"></label>
          <label class="switch small"><input type="checkbox" id="brand" ${c.brand ? 'checked' : ''}><span class="tg"></span>${esc(t('brandTag'))}</label>
        </div>
        <label class="fld">${esc(t('coverText'))}<input type="text" id="ctext" value="${esc(c.text)}"></label>
        <div class="row"><span class="small muted">${c.bgName ? '🖼 ' + esc(c.bgName) : '🎨 ' + esc(t('drawn').replace('{style}', L(JS?.name) || ''))}</span>
          ${JS?.hasImage ? `<button class="btn tiny" id="styleBg">${icon('image')} ${esc(t('styleArt'))}</button>` : ''}
          ${c.bg ? `<button class="btn tiny ghost" id="clearBg">✕</button>` : ''}
          <label class="btn tiny">${icon('upload')} ${esc(t('fromImage'))}<input type="file" id="bgFile" accept="image/*" hidden></label>
          <div class="spacer"></div><button class="btn primary sm" id="saveCover">${icon('check')} ${esc(t('saveCover'))}</button></div>
        ${j.files.videos.length ? `<div><div class="row" style="margin-bottom:8px"><span class="small muted" style="font-weight:600">${esc(t('fromVideo'))}</span><button class="btn tiny" id="mkFrames">${icon('image')} ${esc(t('pickFrames'))}</button></div><div class="thumbs" id="vframes"></div></div>` : ''}
        <div><div class="small muted" style="margin-bottom:8px;font-weight:600">${esc(t('covers'))} — ${esc(t('useAsBg'))}</div><div class="thumbs" id="thumbs"></div></div>
        <div class="panel-box">
          <h4>${icon('chrome')} ${esc(t('chatgptTitle'))}</h4>
          <p class="small muted" style="margin:0">${esc(t('chatgptSub'))}</p>
          <textarea id="gptPrompt" rows="5">${esc(j.texts?.coverPrompt || '')}</textarea>
          <div class="row end"><button class="btn primary sm" id="runGpt">${icon('sparkle')} ${esc(t('runChatgpt'))}</button></div>
        </div>
      </div>
    </div>`);
  const redraw = () => {
    const cv = $('#cv'); if (!cv) return; const [W, H] = c.fmt === 'v' ? [1080, 1920] : [1280, 720];
    cv.width = W; cv.height = H;
    drawCover(cv.getContext('2d'), W, H, { text: c.text, bg: c.bg, accent: c.accent, brand: c.brand, lang: S.textLang, scene: JS?.cover?.scene || 'egg' });
    $$('#fmtSeg button').forEach(x => x.classList.toggle('on', x.dataset.fmt === c.fmt));
  };
  $$('#fmtSeg button', b).forEach(x => x.onclick = () => { c.fmt = x.dataset.fmt; redraw(); });
  $('#accent').oninput = e => { c.accent = e.target.value; redraw(); };
  $('#brand').onchange = e => { c.brand = e.target.checked; redraw(); };
  $('#ctext').oninput = e => { c.text = e.target.value; redraw(); };
  $('#mkFrames') && ($('#mkFrames').onclick = async () => {
    const bt = $('#mkFrames'); bt.disabled = true; bt.innerHTML = '<span class="spin"></span>';
    try { const r = await api(`/api/jobs/${j.id}/frames`, { method: 'POST', body: {} });
      $('#vframes').innerHTML = r.frames.map(x => `<figure><img src="/files/${j.id}/${x.file}?t=${Date.now()}" data-vf="${esc(x.file)}" title="${x.t}s"></figure>`).join('');
      $$('[data-vf]').forEach(im => im.onclick = () => setBg(`/files/${j.id}/${im.dataset.vf}`, im.dataset.vf));
    } catch (e) { toast(e.message); } bt.disabled = false; bt.innerHTML = t('pickFrames'); });
  $('#styleBg') && ($('#styleBg').onclick = () => setBg(`/api/styles/${JS.id}/poster`, L(JS.name)));
  $('#clearBg') && ($('#clearBg').onclick = () => { c.bg = null; c.bgName = ''; renderCoverBox(); });
  $('#bgFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; await api(`/api/jobs/${j.id}/upload?kind=cover&name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f }); setBg(URL.createObjectURL(f), f.name); };
  $('#saveCover').onclick = async () => {
    redraw();
    S.job = { ...S.job, ...(await api(`/api/jobs/${j.id}/cover`, { method: 'POST', body: { dataUrl: $('#cv').toDataURL('image/png'), name: `kapak-panel-${c.fmt === 'v' ? 'dikey' : 'yatay'}-${Date.now()}` } })) };
    toast('✓ ' + t('saved')); renderCoverThumbs(); renderTabs();
  };
  $('#runGpt').onclick = async () => {
    if (!(await ensureConsent())) return;
    const p = $('#gptPrompt').value.trim(); if (!p) return $('#gptPrompt').classList.add('invalid');
    openLive();
    try { const r = await api(`/api/jobs/${j.id}/chatgpt`, { method: 'POST', body: { prompt: p } }); if (r.own) toast(t('ownGpt')); } catch (e) { toast(e.message); }
  };
  redraw(); renderCoverThumbs();
}
function setBg(src, name) {
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => { S.cover.bg = img; S.cover.bgName = name; renderCoverBox(); };
  img.src = src;
}
function renderCoverThumbs() {
  const el = $('#thumbs'); if (!el) return; const j = S.job;
  el.innerHTML = j.files.covers.length ? j.files.covers.map(f => `<figure><img src="/files/${j.id}/${f}" loading="lazy" title="${esc(f)}" data-bg="${esc(f)}"></figure>`).join('') : `<span class="small muted">—</span>`;
  $$('[data-bg]', el).forEach(x => x.onclick = () => setBg(`/files/${j.id}/${x.dataset.bg}`, x.dataset.bg));
}

// ---------- video ----------
function renderVideo() {
  const j = S.job, st = j.status, i = STAGES.indexOf(st.stage);
  const JSv = jobStyle();
  const b = body(head('play', t('videoTitle'), t('videoSub').replace('{style}', L(JSv?.name) || '').replace('{skill}', JSv?.skill || ''), `<span class="small muted">${esc(t('leader'))}</span> ${mtag(S.status.config.leaderModel)}`) + `
    <div class="row"><b>${esc(t('stage.' + st.stage) || st.stage)}</b><span class="muted small">${esc(st.message || '')}</span><div class="spacer"></div><b>${st.percent || 0}%</b></div>
    <div class="progress" style="margin-top:8px"><div style="width:${st.percent || 0}%"></div></div>
    <div class="stages">${STAGES.map((s, k) => `<span class="${k < i || st.stage === 'bitti' ? 'done' : k === i ? 'cur' : ''}">${esc(t('stage.' + s))}</span>`).join('')}</div>
    <div class="row" style="margin:6px 0 16px">
      <button class="btn primary" id="startClaude" ${S.status.claude ? '' : 'disabled'}>${icon('play')} ${esc(t('startClaude'))}</button>
      <button class="btn" id="copyPrompt">${icon('copy')} ${esc(t('copyPrompt'))}</button>
      <label class="btn">${icon('upload')} ${esc(t('uploadVideo'))}<input type="file" id="vidFile" accept="video/*" hidden></label>
    </div>
    <div id="manualCmd"></div>
    ${st.log?.length ? `<pre class="log" style="margin-bottom:16px">${esc(st.log.slice(-40).join('\n'))}</pre>` : ''}
    ${j.files.videos.length ? `<div class="videos">${j.files.videos.map(v => `<figure><video src="/files/${j.id}/${v}" controls preload="metadata"></video><span class="small muted">${esc(v)}</span><button class="btn tiny" data-grab="${esc(v)}">${icon('image')} ${esc(t('grabFrame'))}</button></figure>`).join('')}</div>` : `<div class="empty">${esc(t('noVideo'))}</div>`}`);
  $('#startClaude').onclick = async () => {
    try {
      const r = await api(`/api/jobs/${j.id}/video`, { method: 'POST', body: {} });
      if (r.manual) $('#manualCmd').innerHTML = `<div class="note warn" style="margin-bottom:14px">${esc(t('runManually'))}<pre class="log">${esc(r.command)}</pre></div>`;
      toast('Claude ▶'); refreshJob();
    } catch (e) { toast(e.message); }
  };
  $('#copyPrompt').onclick = async () => copy((await api(`/api/jobs/${j.id}/prompt`)).prompt);
  $('#vidFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; toast('⬆ …'); await api(`/api/jobs/${j.id}/upload?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f }); await refreshJob(); renderVideo(); };
  $$('[data-grab]', b).forEach(x => x.onclick = async () => {
    const v = x.closest('figure').querySelector('video');
    try { await api(`/api/jobs/${j.id}/frame`, { method: 'POST', body: { video: x.dataset.grab, t: v.currentTime } }); toast('✓ ' + t('saved')); refreshJob(); } catch (e) { toast(e.message); }
  });
}

// ---------- yayın ----------
function renderShare() {
  const j = S.job;
  const langs = Object.keys(j.texts?.texts || {}).length ? Object.keys(j.texts.texts) : j.langs;
  const lang = S.shareLang && langs.includes(S.shareLang) ? S.shareLang : langs[0];
  const vid = j.shareVideo || j.files.videos.find(v => v.endsWith(`/${lang}.mp4`)) || j.files.videos[0];
  const cover = j.files.covers[0], tx = j.texts?.texts?.[lang] || {}, sch = j.share.schedule;
  let mode = S.shareMode || 'now';
  const b = body(head('rocket', t('shareTitle'), t('shareSub')) + `
    <div class="publish">
      <div>${vid ? `<video src="/files/${j.id}/${vid}" controls preload="metadata"></video>` : `<div class="ph">${icon('play')}<br>${esc(t('noVideo'))}</div>`}
        ${j.files.videos.length > 1 ? `<select id="shVid" style="margin-top:8px">${j.files.videos.map(v => `<option ${v === vid ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>` : ''}</div>
      <div>${cover ? `<img src="/files/${j.id}/${cover}">` : `<div class="ph">${icon('image')}<br>${esc(t('tabCover'))}</div>`}</div>
      <div class="stack">
        <div class="selects">
          ${singleSel('shLang', 'globe', t('language'), langs.map(l => [l, S.status.langs[l] || l]), lang)}
          <div class="seg" id="shMode" style="align-self:center"><button data-m="now">${esc(t('shareNow'))}</button><button data-m="schedule">${esc(t('schedule'))}</button></div>
        </div>
        <div class="plat-pick">${j.platforms.map(p => `<label><input type="checkbox" name="shp" value="${p}" checked>${pi(p)}${esc(S.status.platforms[p])}${tx[p]?.description ? `<span class="ok">${icon('check')}</span>` : ''}</label>`).join('')}</div>
        <label class="fld" id="atBox">${esc(t('when'))}<input type="datetime-local" id="shAt"></label>
        <label class="switch"><input type="checkbox" id="shAuto"><span class="tg"></span>${esc(t('autoPublish'))}</label>
        <span class="small muted" style="margin-top:-8px">${esc(t('autoNote'))}</span>
        <div class="row end"><button class="btn primary" id="shGo" ${vid ? '' : 'disabled'}></button></div>
        ${sch && !sch.done ? `<div class="note">${esc(t('scheduled'))}: <b>${new Date(sch.at).toLocaleString(getLang())}</b> · ${sch.platforms.join(', ')} <button class="btn tiny ghost" id="unsch">${esc(t('cancel'))}</button></div>` : ''}
        ${j.share.history.length ? `<details><summary class="small muted" style="cursor:pointer">${esc(t('history'))} (${j.share.history.length})</summary><ul class="history">${j.share.history.map(h => `<li><b>${new Date(h.at).toLocaleString(getLang())}</b> · ${esc(h.lang)} · ${Object.entries(h.results || {}).map(([p, r]) => `${p}: ${r.ok ? '✓' : '⚠'} ${esc((r.steps || []).slice(-1)[0] || '')}`).join(' | ')}</li>`).join('')}</ul></details>` : ''}
      </div>
    </div>`);
  const setMode = m => { mode = S.shareMode = m; $$('#shMode button').forEach(x => x.classList.toggle('on', x.dataset.m === m)); $('#atBox').hidden = m !== 'schedule';
    $('#shGo').innerHTML = m === 'now' ? `${icon('rocket')} ${esc(t('openTabs'))}` : `${icon('calendar')} ${esc(t('scheduleBtn'))}`; };
  setMode(mode);
  $$('#shMode button').forEach(x => x.onclick = () => setMode(x.dataset.m));
  bindSingle(b, v => { S.shareLang = v; renderShare(); });
  $('#shVid') && ($('#shVid').onchange = async e => { await api('/api/jobs/' + j.id, { method: 'PATCH', body: { shareVideo: e.target.value } }); await refreshJob(); renderShare(); });
  $('#unsch') && ($('#unsch').onclick = async () => { await api(`/api/jobs/${j.id}/unschedule`, { method: 'POST', body: {} }); await refreshJob(); renderShare(); });
  $('#shGo').onclick = async () => {
    if (!(await ensureConsent())) return;
    const platforms = $$('input[name="shp"]:checked').map(i => i.value); if (!platforms.length) return;
    const req = { platforms, lang, auto: $('#shAuto').checked, mode };
    if (mode === 'schedule') { const at = $('#shAt').value; if (!at) return $('#shAt').classList.add('invalid'); req.at = new Date(at).toISOString(); }
    else openLive();
    try { await api(`/api/jobs/${j.id}/share`, { method: 'POST', body: req }); toast(mode === 'now' ? '🚀' : '✓ ' + t('scheduled')); await refreshJob(); renderShare(); } catch (e) { toast(e.message); }
  };
}

// ---------- bilgi ----------
function renderInfo() {
  const j = S.job;
  body(head('text', `${t('s1')} & ${t('s2')}`, j.id) + `<div class="stack">
    <label class="fld">${esc(t('refLabel'))} (${esc(t('optional'))})<input type="url" id="eRef" value="${esc(j.ref)}"></label>
    <label class="fld">${esc(t('topicLabel'))}<textarea id="eTopic" rows="4">${esc(j.topic)}</textarea></label>
    <label class="fld">${esc(t('notes'))}<textarea id="eNotes" rows="2">${esc(j.notes)}</textarea></label>
    <div class="row"><button class="btn ghost danger" id="delBtn">${icon('trash')} ${esc(t('del'))}</button><button class="btn ghost" id="revealBtn">${icon('folderOpen')} ${esc(t('reveal'))}</button><div class="spacer"></div><button class="btn primary sm" id="saveJob">${icon('check')} ${esc(t('save'))}</button></div></div>`);
  $('#revealBtn').onclick = () => api(`/api/jobs/${j.id}/reveal`);
  $('#delBtn').onclick = async () => { if (!confirm(t('confirmDel'))) return; await api('/api/jobs/' + j.id, { method: 'DELETE' }); S.job = null; location.hash = 'projects'; loadJobs(); };
  $('#saveJob').onclick = async () => { S.job = await api('/api/jobs/' + j.id, { method: 'PATCH', body: { ref: $('#eRef').value, topic: $('#eTopic').value, notes: $('#eNotes').value } }); toast('✓ ' + t('saved')); };
}

// ---------- modeller ----------
function usageBlock(rows, title) {
  if (!rows.length) return `<div class="panel-box"><h4>${esc(title)}</h4><span class="small muted">${esc(t('noUsage'))}</span></div>`;
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);
  return `<div class="panel-box"><h4>${esc(title)}</h4>
    <div class="mbar">${rows.map(r => `<div style="width:${Math.max(r.pct, 1.5)}%;background:${MCOLOR(r.model)}" title="${esc(r.model)} ${r.pct}%"></div>`).join('')}</div>
    <table class="mtable"><thead><tr><th>${esc(t('model'))}</th><th>%</th><th>${esc(t('tokensIn'))}</th><th>${esc(t('tokensOut'))}</th><th>${esc(t('doingWhat'))}</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><i class="sw" style="background:${MCOLOR(r.model)}"></i>${esc(r.model)}</td><td><b>${r.pct}%</b></td><td>${fmt(r.input + r.cacheWrite)}</td><td>${fmt(r.output)}</td><td class="small muted">${Object.entries(r.tasks).sort((a, b) => b[1] - a[1]).map(([k]) => esc(k)).join(', ')}</td></tr>`).join('')}
    </tbody></table></div>`;
}
async function renderJobModels() {
  const ju = await api(`/api/jobs/${S.job.id}/usage`).catch(() => ({ models: [] }));
  const log = (S.job.status.tasks || []).slice(-15).reverse();
  if (S.tab !== 'models') return;
  body(head('cpu', t('modelsTitle'), t('modelsSub'), `<a class="btn sm" href="#models">${icon('gear')} ${esc(t('routingTitle'))}</a>`) + `<div class="stack">
    <div class="row"><span class="small muted">${esc(t('leader'))}</span>${mtag(S.status.config.leaderModel)}</div>
    ${usageBlock(ju.models, t('usageJob'))}
    ${log.length ? `<div class="panel-box"><h4>${esc(t('delegations'))}</h4><ul class="history">${log.map(x => `<li>${mtag(x.model || '?')} <b>${esc(x.agent || '')}</b> — ${esc(x.task)}</li>`).join('')}</ul></div>` : ''}</div>`);
}
function modelOptions(sel, withInherit) {
  const fam = { opus: 'Opus', fable: 'Fable', sonnet: 'Sonnet', haiku: 'Haiku' };
  const ch = S.status.models.choices;
  let html = withInherit ? `<option value="inherit" ${sel === 'inherit' ? 'selected' : ''}>↑ ${esc(t('leader'))}</option>` : '';
  for (const [f, name] of Object.entries(fam)) html += `<optgroup label="${name}">${ch.filter(c => c.family === f).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.label)}${c.credit ? ' · ' + t('credit') : ''}${c.soon ? ' · ' + t('soon') : ''}</option>`).join('')}</optgroup>`;
  if (sel && !ch.some(c => c.id === sel) && sel !== 'inherit') html += `<option selected value="${esc(sel)}">${esc(sel)}</option>`;
  return html;
}
async function renderModelsPage() {
  S.job = null; setNav('models');
  const gu = await api('/api/usage').catch(() => ({ models: [] }));
  const st = S.status, cfg = st.config, P = st.models.presets;
  const cost = n => '●'.repeat(n) + '<span style="opacity:.25">' + '●'.repeat(5 - n) + '</span>';
  const presetCost = { minimum: 1, tasarruf: 1, ekonomik: 1, dengeli: 3, kalite: 5 };
  main(`<section class="hero compact"><h1>${esc(t('modelsTitle'))}</h1><p>${esc(t('modelsSub'))}</p></section>
    <section class="card"><div class="stack">
      <h3>${esc(t('presetTitle'))}</h3>
      <div class="presets">${Object.keys(P).map(k => `<button class="preset ${cfg.preset === k ? 'on' : ''}" data-preset="${k}"><b>${esc(t('presets.' + k)[0])}<span class="spacer"></span><span class="cost">${cost(presetCost[k])}</span></b><small>${esc(t('presets.' + k)[1])}</small><span class="row" style="gap:6px;margin-top:4px">${mtag(P[k].leaderModel)}</span></button>`).join('')}</div>
      <div class="grid2" style="align-items:start">
        <label class="fld">${esc(t('leader'))}<select id="leaderSel">${modelOptions(cfg.leaderModel)}</select><span class="small" style="font-weight:400">${esc(t('leaderHint'))}</span></label>
        <label class="fld">${esc(t('custom'))}<input type="text" id="leaderCustom" placeholder="claude-opus-5-6 ↵"></label>
      </div>
      <h3 style="margin-top:8px">${esc(t('routingTitle'))}</h3>
      <div style="overflow-x:auto"><table class="mtable"><thead><tr><th>${esc(t('task'))}</th><th>${esc(t('agent'))}</th><th>${esc(t('model'))}</th><th>${esc(t('modelUse'))}</th></tr></thead><tbody>
      ${st.models.tasks.map(r => { const c = st.models.choices.find(x => x.id === r.model); return `<tr><td>${esc(getLang() === 'tr' || getLang() === 'az' ? r.tr : r.en)}</td><td class="small muted">${r.isLeader ? '👑 ' + esc(t('leader')) : `<code>${esc(r.agent)}</code>`}</td>
        <td>${r.isLeader ? mtag(r.model) : `<select data-route="${r.key}">${modelOptions(r.model, true)}</select>`}</td><td class="small muted">${c ? esc(c.use) : ''}</td></tr>`; }).join('')}
      </tbody></table></div>
    </div></section>
    ${usageBlock(gu.models, t('usageAll'))}`);
  const saveCfg = async patch => { S.status.config = await api('/api/config', { method: 'POST', body: patch }); await loadStatus(); toast('✓ ' + t('saved')); renderModelsPage(); };
  $$('[data-preset]').forEach(b => b.onclick = () => saveCfg({ preset: b.dataset.preset }));
  $('#leaderSel').onchange = e => saveCfg({ leaderModel: e.target.value, preset: 'ozel' });
  $('#leaderCustom').onchange = e => e.target.value.trim() && saveCfg({ leaderModel: e.target.value.trim(), preset: 'ozel' });
  $$('[data-route]').forEach(s => s.onchange = () => saveCfg({ routing: { [s.dataset.route]: s.value }, preset: 'ozel' }));
}

// ---------- ayarlar / yardım ----------
function renderSettings() {
  S.job = null; setNav('settings');
  const s = S.status, c = s.config;
  const env = [['Claude Code', s.claude], ['Google Chrome', s.chrome], ['ffmpeg', s.ffmpeg], ['yumurta-stili skill', s.skill]];
  main(`<section class="hero compact"><h1>${esc(t('settingsTitle'))}</h1><p>${esc(t('settingsSub'))}</p></section>
    <section class="card"><div class="stack">
      <label class="fld">${esc(t('defaultCta'))}<textarea id="cfgCta" rows="3" placeholder="${esc(t('ctaPh'))}">${esc(c.cta)}</textarea></label>
      <label class="fld">${esc(t('houseRules'))}<textarea id="cfgRules" rows="6" placeholder="${esc(t('houseRulesPh'))}">${esc(c.houseRules)}</textarea></label>
      <label class="fld">${esc(t('defVoice'))}<input type="text" id="cfgVoice" value="${esc(c.voiceName || '')}" placeholder="${esc(t('vsNamePh'))}"></label>
      <div class="fld">${esc(t('elKey'))}<div class="row" style="gap:8px"><input type="password" id="elKey" autocomplete="off" placeholder="${esc(s.elevenKey ? t('elKeySet') : 'sk_…')}" style="flex:1"><button class="btn sm" id="elKeySave">${esc(t('save'))}</button>${s.elevenKey ? `<button class="btn sm danger" id="elKeyDel">✕</button>` : ''}</div><span class="small muted">${esc(t('elKeyHint'))}</span></div>
      <div class="fld">${esc(t('refVids'))}<span class="small muted">${esc(t('refVidsHint'))}</span><div id="refList" class="ref-list"></div><label class="btn sm" style="align-self:flex-start">${icon('upload')} ${esc(t('refAdd'))}<input type="file" id="refFile" accept="video/*" multiple hidden></label></div>
      <div class="fld">${esc(t('localSkills'))}<div id="localSkills" class="small muted">…</div></div>
      <label class="fld">${esc(t('skillPath'))}<input type="text" id="cfgSkill" value="${esc(c.skillPath)}" placeholder="${esc(s.skillPath)}"></label>
      <div class="row end"><button class="btn primary" id="cfgSave">${icon('check')} ${esc(t('save'))}</button></div>
    </div></section>
    <section class="card"><div class="grid2">
      <div class="stack"><h3>${esc(t('envTitle'))}</h3>${env.map(([n, ok]) => `<div class="row"><span class="pdot ${ok ? 'done' : ''}" style="${ok ? '' : 'background:var(--err)'}"></span>${esc(n)}<div class="spacer"></div><span class="small muted">${ok ? '✓' : '✕'}</span></div>`).join('')}
        <div class="row"><button class="btn sm" id="loginBtn2">🔑 ${esc(t('login'))}</button></div></div>
      <div class="stack"><h3>${esc(t('chromeAccess'))}</h3>
        <div class="seg" id="cmode"><button data-cm="own" class="${c.chromeMode !== 'panel' ? 'on' : ''}">${esc(t('cmOwn'))}</button><button data-cm="panel" class="${c.chromeMode === 'panel' ? 'on' : ''}">${esc(t('cmPanel'))}</button></div>
        <p class="small muted" style="margin:0">${esc(c.chromeMode === 'panel' ? t('cmPanelHint') : t('cmOwnHint'))}</p><div class="row">${c.chromeConsent ? `<span class="mtag" style="background:color-mix(in srgb,var(--ok) 18%,transparent);color:var(--ok)">${esc(t('granted'))}</span>` : `<span class="mtag" style="background:var(--field);color:var(--muted)">${esc(t('notGranted'))}</span>`}</div>
        <p class="small muted" style="margin:0">${esc(t('consentBody'))}</p>
        <div class="row">${c.chromeConsent ? `<button class="btn sm danger" id="revokeBtn">${esc(t('revoke'))}</button>` : `<button class="btn sm" id="grantBtn">${esc(t('grant'))}</button>`}</div></div>
    </div></section>`);
  $('#cfgSave').onclick = async () => { S.status.config = await api('/api/config', { method: 'POST', body: { cta: $('#cfgCta').value, houseRules: $('#cfgRules').value, skillPath: $('#cfgSkill').value.trim(), voiceName: $('#cfgVoice').value.trim() } }); await loadStatus(); toast('✓ ' + t('saved')); };
  const saveKey = async k => { try { await api('/api/elevenlabs/key', { method: 'POST', body: { key: k } }); await loadStatus(); toast('✓ ' + t('saved')); renderSettings(); } catch (e) { toast(e.message); } };
  $('#elKeySave').onclick = () => { const k = $('#elKey').value.trim(); if (k) saveKey(k); };
  $('#elKeyDel') && ($('#elKeyDel').onclick = () => saveKey(''));
  const refsLoad = () => api('/api/refs').then(list => { $('#refList').innerHTML = list.length ? list.map(r => `<figure><img src="/api/refs/img?style=${encodeURIComponent(r.style)}&id=${encodeURIComponent(r.id)}" alt=""><figcaption><b>${esc(r.name)}</b> · ${esc(t('refStats')(r.luma, r.sat, r.darkPct))} <button class="btn sm danger" data-refdel="${esc(r.id)}" data-refstyle="${esc(r.style)}">✕</button></figcaption></figure>`).join('') : `<p class="small muted">${esc(t('refNone'))}</p>`;
    $$('[data-refdel]').forEach(b => b.onclick = () => api(`/api/refs?style=${encodeURIComponent(b.dataset.refstyle)}&id=${encodeURIComponent(b.dataset.refdel)}`, { method: 'DELETE' }).then(refsLoad)); }).catch(() => {});
  refsLoad();
  $('#refFile').onchange = async e => { for (const f of e.target.files) { toast(t('refWorking')(f.name)); try { const r = await fetch(`/api/refs?style=yumurta-kafa&name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f }); if (!r.ok) throw new Error((await r.json()).error); } catch (er) { toast(er.message); } } refsLoad(); };
  api('/api/skills').then(list => { $('#localSkills').innerHTML = list.length ? `<p style="margin:0 0 6px">${esc(t('localSkillsHint'))}</p>` + list.map(k => `<div class="row" style="gap:8px"><span class="pdot done"></span><b>${esc(k.id)}</b>${k.engine ? `<span class="mtag">engine</span>` : ''}${k.tools.length ? `<span class="mtag">${k.tools.length} tools</span>` : ''}</div>`).join('') : esc(t('noLocalSkills')); }).catch(() => {});
  $$('[data-cm]').forEach(b => b.onclick = async () => { S.status.config = await api('/api/config', { method: 'POST', body: { chromeMode: b.dataset.cm } }); await loadStatus(); $('#live').hidden = b.dataset.cm !== 'panel'; renderSettings(); });
  $('#loginBtn2').onclick = async () => { const r = await api('/api/claude/login', { method: 'POST', body: {} }); toast(r.manual ? r.command : '🔑'); };
  $('#revokeBtn') && ($('#revokeBtn').onclick = async () => { await api('/api/browser', { method: 'POST', body: { action: 'close' } }).catch(() => {}); S.status.config = await api('/api/config', { method: 'POST', body: { chromeConsent: false } }); renderSettings(); });
  $('#grantBtn') && ($('#grantBtn').onclick = async () => { if (await ensureConsent()) renderSettings(); });
}
function renderHelp() {
  S.job = null; setNav('help');
  main(`<section class="hero compact"><h1>${esc(t('helpTitle'))}</h1><p>${esc(t('helpSub'))}</p></section>
    <section class="card"><ol class="steps-help">${t('help').map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol></section>
    <section class="card"><div class="stack small"><b>Kurulum / Setup</b><div><code>npm run setup</code> → <code>npm start</code> → <code>http://localhost:4747</code></div>
      <div class="muted">README.md · <a href="https://asantekdigital.com" target="_blank" rel="noopener" style="color:var(--accent)">asantekdigital.com</a></div></div></section>`);
}

// ---------------- Chrome izni + canlı yayın ----------------
async function ensureConsent() {
  if (S.status.config.chromeMode !== 'panel') return true;   // kendi Chrome'um: otomasyon yok, izin gerekmez
  if (S.status.config.chromeConsent) return true;
  const dlg = $('#consent');
  const ans = await new Promise(res => { dlg.onclose = () => res(dlg.returnValue); $$('button', dlg).forEach(b => b.onclick = () => dlg.close(b.value)); dlg.showModal(); });
  if (ans !== 'yes') return false;
  S.status.config = await api('/api/config', { method: 'POST', body: { chromeConsent: true } });
  return true;
}
function openLive() { $('#live').classList.remove('collapsed'); }
function initLive() {
  const es = new EventSource('/api/live'); let last = 0;
  es.addEventListener('frame', e => { $('#liveImg').src = 'data:image/jpeg;base64,' + e.data; $('#liveEmpty').hidden = true; last = Date.now(); });
  es.addEventListener('setup', e => onSetupEvent(JSON.parse(e.data)));
  es.addEventListener('log', e => {
    const msg = JSON.parse(e.data), log = $('#liveLog');
    log.textContent = (log.textContent + '\n' + msg).trim().split('\n').slice(-60).join('\n'); log.scrollTop = log.scrollHeight;
    if (/✅|⚠️/.test(msg)) { toast(msg.replace(/^\[.*?\]\s*/, '')); refreshJob().then(() => S.tab === 'cover' && renderCoverThumbs()); }
  });
  setInterval(() => { const on = Date.now() - last < 3000; $('#live').classList.toggle('on', on); $('#liveState').textContent = on ? t('live') : ''; }, 1000);
  $('#liveToggle').onclick = () => $('#live').classList.toggle('collapsed');
  $('#chromeOpen').onclick = async () => { if (!(await ensureConsent())) return; openLive(); try { await api('/api/browser', { method: 'POST', body: { action: 'open' } }); } catch (e) { toast(e.message); } };
}

// ---------------- yönlendirme ----------------
async function route() {
  const h = location.hash.slice(1) || 'new';
  const q = new URLSearchParams(h.includes('=') ? h : '');
  if (q.get('job')) return openJob(q.get('job'), q.get('tab')).catch(() => { location.hash = 'projects'; });
  ({ projects: renderProjects, models: renderModelsPage, settings: renderSettings, help: renderHelp, setup: renderSetup }[h.split('&')[0]] || renderNew)();
}

async function init() {
  $('#year').textContent = new Date().getFullYear();
  paint();
  $('#langPop').innerHTML = Object.entries(UI_LANGS).map(([k, v]) => `<button data-lang="${k}" class="${k === getLang() ? 'on' : ''}">${esc(v)}<span class="spacer"></span><span class="small muted">${k.toUpperCase()}</span></button>`).join('');
  $$('[data-lang]').forEach(b => b.onclick = () => { setLang(b.dataset.lang); $$('[data-lang]').forEach(x => x.classList.toggle('on', x === b)); applyI18n(); $('#langDd').classList.remove('open'); S.job = null; route(); });
  $$('[data-theme-btn]').forEach(b => b.onclick = () => { setTheme(b.dataset.themeBtn); $('#themeDd').classList.remove('open'); });
  $('#menuBtn').onclick = () => $('.side').classList.toggle('open');
  $('#search').oninput = () => { loadJobs(); if (location.hash.startsWith('#projects')) renderProjects(); else if ($('#search').value) location.hash = 'projects'; };
  applyI18n(); setTheme(document.documentElement.dataset.theme);
  await loadStatus();
  await Promise.all([loadStyles(), loadSetup()]);
  if (S.setup && !S.setup.ready && !localStorage.getItem('setupSeen') && !location.hash) location.hash = 'setup';
  initLive();
  $('#live').hidden = S.status.config.chromeMode !== 'panel';
  window.addEventListener('hashchange', route);
  await loadJobs(); await route();
  setInterval(() => { refreshJob(); loadJobs(); }, 4000);
}
init();
