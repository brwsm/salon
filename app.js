import base from './config.js';
import { SURVEY_VERSION, QUESTION, DEFAULT_COUNTRY, TEXT_MAX, OTHER_MAX, currencyOf } from './questions.js';
import { optionsOf, visible, isAnswered, problem, toggle, clean, nextId, prevId, firstOpen, progress, fill, translator, labelFor, titleFor, assignFee } from './logic.js';
const STORE = 'survey.v2';
const local = await import('./config.local.js').then((m) => m.default, () => ({}));
const config = { ...base, ...local, brand: { ...base.brand, ...(local.brand || {}) }, api: { ...base.api, ...(local.api || {}) } };
const TEXTS = Object.fromEntries(await Promise.all([...new Set([...config.languages, 'en'])].map(async (l) => [l, (await import(`./i18n/${l}.js`)).default])));
const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const main = $('main');

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
const pickLang = () => {
  const asked = params.get('lang');
  if (config.languages.includes(asked)) return asked;
  const nav = (navigator.languages || [navigator.language || '']).map((l) => l.slice(0, 2).toLowerCase());
  return nav.find((l) => config.languages.includes(l)) || config.defaultLang;
};
const fresh = () => ({ session: uuid(), lang: pickLang(), langChosen: config.languages.includes(params.get('lang')), answers: {}, contact: {}, at: null, started: 0, activeMs: 0, maxPct: 0, sent: false, src: (params.get('src') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) });
let state = fresh();
try {
  const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (saved && saved.session && saved.version === SURVEY_VERSION) state = { ...state, ...saved, lang: config.languages.includes(params.get('lang')) ? params.get('lang') : saved.lang };
} catch { /* private mode or damaged data: start fresh */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ ...state, version: SURVEY_VERSION })); } catch { /* storage unavailable: the survey still works in memory */ } };
let lastTick = Date.now();
const tick = () => { const now = Date.now(); state.activeMs += Math.min(now - lastTick, 60000); lastTick = now; };

const t = (path, p) => translator(TEXTS[state.lang], TEXTS.en)(path, p);
const country = () => state.answers.A5 || DEFAULT_COUNTRY[state.lang] || 'SI';
const label = (q, code) => labelFor(TEXTS[state.lang], q, code, country()) ?? labelFor(TEXTS.en, q, code, country()) ?? code;
const title = (q) => titleFor(TEXTS[state.lang], q, state.answers, country()) ?? titleFor(TEXTS.en, q, state.answers, country());
function ordered(q) {
  const list = optionsOf(q, state.answers, state.session);
  if (q.id !== 'A5') return list;
  const mine = DEFAULT_COUNTRY[state.lang];
  return mine ? [mine, ...list.filter((c) => c !== mine)] : list;
}

const live = () => !!config.api.url;
const kind = () => (params.get('kind') === 'synthetic' ? 'synthetic' : config.status === 'live' ? 'real' : 'preview');
async function rpc(name, body, { keepalive = false } = {}) {
  if (!live()) return 'ok';
  const res = await fetch(`${config.api.url}/rest/v1/rpc/${name}`, {
    method: 'POST', keepalive,
    headers: { 'Content-Type': 'application/json', apikey: config.api.key, Authorization: `Bearer ${config.api.key}`, ...(config.api.schema ? { 'Content-Profile': config.api.schema } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
const ping = (name, body) => rpc(name, body, { keepalive: true }).catch(() => {});
const common = () => ({ p_session: state.session, p_lang: state.lang, p_version: SURVEY_VERSION, p_kind: kind(), p_src: state.src || null });

const rich = (s) => String(s).split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? Object.assign(document.createElement('em'), { textContent: part }) : part));
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
  return n;
};
function chrome() {
  document.documentElement.lang = state.lang;
  document.title = t('ui.study');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#7E84E8');
  $('study').textContent = t('ui.study');
  $('mark').textContent = config.brand.mark || '';
  $('lang-label').textContent = t('ui.language');
  const banner = $('banner');
  banner.hidden = config.status === 'live';
  banner.textContent = t('ui.preview');
  const sel = $('lang');
  if (!sel.options.length) {
    for (const l of config.languages) sel.append(el('option', { value: l, text: TEXTS[l].lang }));
    sel.addEventListener('change', () => { state.lang = sel.value; state.langChosen = true; save(); render(); });
  }
  sel.value = state.lang;
}
function setBar(pct) {
  const bar = $('bar');
  bar.hidden = pct == null;
  if (pct == null) return;
  state.maxPct = Math.max(state.maxPct || 0, pct);
  const shown = Math.round(state.maxPct * 100);
  bar.firstElementChild.style.width = `${shown}%`;
  bar.setAttribute('aria-valuenow', shown);
  bar.setAttribute('aria-valuetext', t('ui.progress', { pct: shown }));
}
function mount(screen, focusEl) {
  main.replaceChildren(screen);
  window.scrollTo(0, 0);
  (focusEl || main).focus({ preventScroll: true });
}
function render() {
  chrome();
  if (state.sent) return renderDone();
  if (!state.langChosen) return renderLanguages();
  if (!state.at || !QUESTION[state.at]) return renderIntro();
  return renderQuestion(QUESTION[state.at]);
}

function renderLanguages() {
  setBar(null);
  const h1 = el('h1', { tabindex: '-1' }, rich(t('ui.lang_title')));
  const others = config.languages.filter((l) => l !== state.lang).map((l) => TEXTS[l].ui.lang_title).join(' · ');
  mount(el('section', { class: 'screen langs' },
    el('div', { class: 'hero' }, el('p', { class: 'pill', text: t('ui.study') }), h1, el('p', { class: 'lead small', text: others })),
    el('div', { class: 'opts lang-grid', role: 'list' }, config.languages.map((l) => el('button', {
      class: `opt lang-opt${l === state.lang ? ' near' : ''}`, type: 'button', role: 'listitem', lang: l, 'data-lang': l,
      onclick: () => { state.lang = l; state.langChosen = true; save(); render(); },
    }, el('span', { class: 'code', text: l.toUpperCase(), 'aria-hidden': 'true' }), el('span', { text: TEXTS[l].lang })))),
  ), h1);
}

function renderIntro() {
  setBar(null);
  const resuming = Object.keys(state.answers).length > 0;
  const h1 = el('h1', { tabindex: '-1' }, rich(t('ui.intro_title')));
  const points = TEXTS[state.lang].ui.intro_points.map((p, i) => el('li', {}, el('b', { text: String(i + 1).padStart(2, '0'), 'aria-hidden': 'true' }), el('span', { text: p })));
  mount(el('section', { class: 'screen intro' },
    el('div', { class: 'hero' },
      el('p', { class: 'pill', text: t('ui.study') }), h1,
      el('p', { class: 'lead', text: t('ui.intro_lead') })),
    el('ul', { class: 'points' }, points),
    el('div', {}, el('button', { class: 'link', type: 'button', id: 'privacy', text: t('ui.privacy_link'), onclick: openPrivacy })),
    el('div', { class: 'foot' },
      el('button', { class: 'btn', type: 'button', id: 'start', text: resuming ? t('ui.resume') : t('ui.start'), onclick: () => start(false) }),
      resuming && el('button', { class: 'btn text', type: 'button', id: 'restart', text: t('ui.restart'), onclick: () => start(true) })),
  ), h1);
}
function openPrivacy() {
  const d = el('dialog', { 'aria-labelledby': 'privacy-title' }, el('div', { class: 'sheet' },
    el('h2', { id: 'privacy-title', text: t('ui.privacy_title') }),
    TEXTS[state.lang].ui.privacy_body.map((p) => el('p', { text: fill(p, { email: config.contactEmail, organizer: config.controller }) })),
    el('button', { class: 'btn', type: 'button', text: t('ui.close'), onclick: () => d.close() })));
  d.addEventListener('close', () => { d.remove(); $('privacy')?.focus(); });
  document.body.append(d);
  d.showModal();
}
function start(restart) {
  if (restart) { const lang = state.lang; state = { ...fresh(), lang }; }
  if (!state.started) { state.started = Date.now(); ping('survey_start', { ...common(), p_hp: null }); }
  lastTick = Date.now();
  const list = visible(state.answers);
  state.at = (state.at && QUESTION[state.at] ? state.at : null) || (Object.keys(state.answers).length ? firstOpen(state.answers) || list[list.length - 1].id : list[0].id);
  save();
  render();
}

function renderQuestion(q) {
  setBar(progress(q.id, state.answers));
  const a = state.answers;
  if (q.id === 'J7' && !a.J8) { a.J8 = assignFee(state.session); save(); }
  const h1 = el('h1', { id: 'q-title', tabindex: '-1', text: title(q) });
  const qt = TEXTS[state.lang].q[q.id] || TEXTS.en.q[q.id];
  const hint = qt.h || (q.type === 'multi' ? (q.max ? t('ui.pick_up_to', { n: q.max }) : t('ui.pick_all')) : '');
  const hintText = [q.optional && q.type !== 'contact' ? t('ui.optional') : '', hint].filter(Boolean).join(' · ');
  const error = el('p', { class: 'error', id: 'q-error', role: 'alert' });
  const status = el('p', { class: 'status', 'aria-live': 'polite' });
  const body = [];
  const fail = (code) => { error.textContent = code ? t(`ui.err_${code}`, { n: q.max }) : ''; };

  if (q.type === 'info') body.push(el('p', { class: 'body', text: qt.body }));

  if (q.type === 'contact') body.push(contactFields(fail));

  if (q.type === 'single' || q.type === 'multi') {
    const multi = q.type !== 'single';
    const codes = ordered(q);
    const otherField = q.other ? el('div', { class: 'field', hidden: true },
      el('label', { class: 'sr', for: 'other', text: label(q, q.other) }),
      el('input', { class: 'input', id: 'other', type: 'text', maxlength: OTHER_MAX, placeholder: t('ui.other_placeholder'), value: a[`${q.id}_other`] || '', autocomplete: 'off',
        oninput: (e) => { a[`${q.id}_other`] = e.target.value; save(); } })) : null;
    const sync = () => {
      const v = a[q.id];
      const on = q.other && (v === q.other || (Array.isArray(v) && v.includes(q.other)));
      if (otherField) otherField.hidden = !on;
      if (q.max) status.textContent = t('ui.picked', { n: Array.isArray(v) ? v.length : 0, max: q.max });
    };
    const list = el('div', { class: `opts${q.layout === 'compact' ? ' compact' : ''}`, role: multi ? 'group' : 'radiogroup', 'aria-labelledby': 'q-title', 'aria-describedby': 'q-hint q-error' },
      codes.map((code) => {
        const checked = multi ? Array.isArray(a[q.id]) && a[q.id].includes(code) : a[q.id] === code;
        const input = el('input', { type: multi ? 'checkbox' : 'radio', name: q.id, value: code, checked });
        let byPointer = false;
        input.addEventListener('pointerdown', () => { byPointer = true; });
        input.addEventListener('change', () => {
          tick();
          fail('');
          if (multi) {
            const next = toggle(q, a[q.id], code);
            if (next === null) { input.checked = false; fail('too_many'); return; }
            a[q.id] = next;
            for (const other of list.querySelectorAll('input')) other.checked = next.includes(other.value);
          } else a[q.id] = code;
          save();
          sync();
          if (q.other && code === q.other && input.checked) { otherField.querySelector('input').focus(); return; }
          if (!multi && byPointer) setTimeout(() => go(1), 180);
          byPointer = false;
        });
        return el('label', { class: `opt${multi ? ' check' : ''}` }, input, el('span', { class: 'box', 'aria-hidden': 'true' }), el('span', { text: label(q, code) }));
      }));
    body.push(list, otherField);
    sync();
  }

  if (q.type === 'text') {
    const count = el('p', { class: 'count', 'aria-hidden': 'true' });
    const area = el('textarea', { id: 'answer', maxlength: TEXT_MAX, placeholder: t('ui.text_placeholder'), 'aria-labelledby': 'q-title', 'aria-describedby': 'q-hint' });
    area.value = a[q.id] || '';
    const upd = () => { count.textContent = `${area.value.length} / ${TEXT_MAX}`; };
    area.addEventListener('input', () => { a[q.id] = area.value; save(); upd(); });
    upd();
    body.push(el('div', { class: 'opts' }, area), count);
  }

  const back = prevId(q.id, a);
  const last = nextId(q.id, a) === null;
  const nextText = last ? t('ui.submit') : q.type === 'info' ? t('ui.continue') : t('ui.next');
  const screen = el('section', { class: 'screen' },
    el('p', { class: 'eyebrow', text: t(`ui.modules.${q.module}`) }), h1,
    el('p', { class: 'hint', id: 'q-hint', text: hintText }),
    body, q.max ? status : null, error,
    el('div', { class: 'spacer' }),
    el('div', { class: 'foot' },
      el('button', { class: 'btn ghost', type: 'button', id: 'back', 'aria-label': t('ui.back'), text: '←', onclick: () => go(-1) }),
      el('button', { class: 'btn', type: 'button', id: 'next', text: nextText, onclick: () => go(1) }),
      q.optional && !last && q.type === 'text' && el('button', { class: 'btn text', type: 'button', id: 'skip', text: t('ui.skip'), onclick: () => { delete a[q.id]; go(1); } })));
  screen.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { e.preventDefault(); go(1); }
  });
  screen._fail = fail;
  mount(screen, h1);
  if (!back) $('back').onclick = () => { state.at = null; save(); render(); };
}

function contactFields(fail) {
  const c = state.contact;
  const set = (k) => (e) => { c[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; save(); fail(''); };
  const field = (id, key, type, auto, max) => el('div', { class: 'field' }, el('label', { for: id, text: t(`ui.contact_${key}`) }),
    el('input', { class: 'input', id, type, autocomplete: auto, maxlength: max, value: c[key] || '', inputmode: type === 'email' ? 'email' : null, oninput: set(key) }));
  return el('div', { id: 'contact' },
    field('email', 'email', 'email', 'email', 120),
    el('p', { class: 'note', text: t('ui.contact_note', { email: config.contactEmail }) }),
    el('div', { class: 'hp', 'aria-hidden': 'true' }, el('label', { for: 'website', text: 'Website' }), el('input', { id: 'website', type: 'text', tabindex: '-1', autocomplete: 'off', oninput: set('hp') })));
}

let busy = false;
let justSent = false;
async function go(step) {
  if (busy) return;
  const q = QUESTION[state.at];
  const fail = main.firstElementChild?._fail || (() => {});
  tick();
  if (step < 0) { state.at = prevId(q.id, state.answers) || q.id; save(); return render(); }
  if (q.type === 'info') state.answers[q.id] = true;
  if (q.type === 'text' && state.answers[q.id] !== undefined && !state.answers[q.id].trim()) delete state.answers[q.id];
  const bad = problem(q, state.answers);
  if (bad) return fail(bad);
  if (q.type === 'contact') {
    const email = (state.contact.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('email');
    if (email) state.answers[q.id] = ['gift']; else delete state.answers[q.id];
  }
  state.answers = clean(state.answers);
  const next = nextId(q.id, state.answers);
  if (next) {
    state.at = next;
    save();
    ping('survey_progress', { p_session: state.session, p_at: next, p_n: visible(state.answers).filter((x) => isAnswered(x, state.answers)).length });
    return render();
  }
  await submit(fail);
}

async function submit(fail) {
  busy = true;
  const btn = $('next');
  const text = btn.textContent;
  btn.disabled = true;
  btn.textContent = t('ui.sending');
  const wants = state.answers.L1 || [];
  const answers = { ...state.answers };
  delete answers.L1;
  const c = state.contact;
  const contact = wants.length ? { email: (c.email || '').trim(), name: null, handle: null, wants: ['gift'], link: false } : null;
  const meta = { seconds: Math.round(state.activeMs / 1000), currency: currencyOf(country()), width: window.innerWidth, touch: navigator.maxTouchPoints > 0, lang_ui: state.lang };
  try {
    const result = await rpc('survey_submit', { ...common(), p_answers: answers, p_meta: meta, p_contact: contact, p_hp: c.hp || null });
    if (result === 'busy') throw Object.assign(new Error('busy'), { busy: true });
    if (result !== 'ok' && result !== 'duplicate') throw new Error(String(result));
    state = { ...state, sent: true, hadContact: !!contact, answers: {}, contact: {}, at: null };
    save();
    busy = false;
    justSent = true;
    render();
  } catch (e) {
    busy = false;
    btn.disabled = false;
    btn.textContent = text;
    fail(e.busy ? 'busy' : 'send');
  }
}

function renderDone() {
  setBar(null);
  const h1 = el('h1', { tabindex: '-1' }, rich(t(justSent || config.status !== 'live' ? 'ui.done_title' : 'ui.already_title')));
  mount(el('section', { class: 'screen end' }, el('div', { class: 'tick', 'aria-hidden': 'true' }), h1,
    el('p', { class: 'lead', text: t(justSent || config.status !== 'live' ? 'ui.done_body' : 'ui.already_body') }),
    state.hadContact && el('p', { class: 'note', text: t('ui.done_contact') }),
    config.status !== 'live' && el('div', { class: 'foot' }, el('button', { class: 'btn soft', type: 'button', id: 'again', text: t('ui.restart'), onclick: () => { const lang = state.lang; state = { ...fresh(), lang }; save(); render(); } }))), h1);
}

window.addEventListener('pagehide', () => { tick(); save(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lastTick = Date.now(); else { tick(); save(); } });
render();
