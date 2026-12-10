import { QUESTIONS, QUESTION, MONEY, EXAMPLE_PRICE, FEE_STEPS, FEE_ARMS, SYSTEM_NAMES, currencyOf, TEXT_MAX, OTHER_MAX } from './questions.js';

function rng(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function optionsOf(q, answers, seed = '') {
  const base = typeof q.options === 'function' ? q.options(answers) : q.options || [];
  if (!q.shuffle) return [...base];
  const last = base.filter((c) => (q.last || []).includes(c));
  const rest = base.filter((c) => !(q.last || []).includes(c));
  const r = rng(`${seed}:${q.id}`);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...rest, ...last];
}

export const isShown = (q, answers) => !q.show || !!q.show(answers);
export const visible = (answers) => QUESTIONS.filter((q) => q.type !== 'assign' && isShown(q, answers));

export function isAnswered(q, answers) {
  const v = answers[q.id];
  if (q.type === 'info') return answers[q.id] === true;
  if (q.type === 'text') return typeof v === 'string' && v.trim().length > 0;
  if (q.type === 'multi' || q.type === 'contact') return Array.isArray(v) && v.length > 0;
  return typeof v === 'string' && v.length > 0;
}

export function problem(q, answers) {
  const v = answers[q.id];
  if (q.type === 'info') return null;
  if (!isAnswered(q, answers)) return q.optional ? null : 'required';
  const allowed = optionsOf(q, answers);
  if (q.type === 'single' && !allowed.includes(v)) return 'invalid';
  if (q.type === 'multi' || q.type === 'contact') {
    if (v.some((c) => !allowed.includes(c))) return 'invalid';
    if (q.max && v.length > q.max) return 'too_many';
    if (q.exclusive && v.length > 1 && v.some((c) => q.exclusive.includes(c))) return 'invalid';
  }
  if (q.type === 'text' && v.length > TEXT_MAX) return 'too_long';
  const other = answers[`${q.id}_other`];
  if (other !== undefined && (typeof other !== 'string' || other.length > OTHER_MAX)) return 'too_long';
  return null;
}

export function toggle(q, current, code) {
  const now = Array.isArray(current) ? current : [];
  if (now.includes(code)) return now.filter((c) => c !== code);
  if ((q.exclusive || []).includes(code)) return [code];
  const kept = now.filter((c) => !(q.exclusive || []).includes(c));
  if (q.max && kept.length >= q.max) return null;
  return [...kept, code];
}

export function clean(answers) {
  let out = { ...answers };
  for (let pass = 0; pass < 4; pass++) {
    const next = {};
    for (const q of QUESTIONS) {
      if (!isShown(q, out) || out[q.id] === undefined) continue;
      const allowed = q.type === 'text' || q.type === 'info' ? null : optionsOf(q, out);
      let v = out[q.id];
      if (allowed && Array.isArray(v)) v = v.filter((c) => allowed.includes(c));
      if (allowed && typeof v === 'string' && !allowed.includes(v)) continue;
      if (Array.isArray(v) && v.length === 0) continue;
      next[q.id] = v;
      const other = out[`${q.id}_other`];
      const otherOn = q.other && (v === q.other || (Array.isArray(v) && v.includes(q.other)));
      if (otherOn && typeof other === 'string' && other.trim()) next[`${q.id}_other`] = other.trim().slice(0, OTHER_MAX);
    }
    if (JSON.stringify(next) === JSON.stringify(out)) return next;
    out = next;
  }
  return out;
}

export function nextId(id, answers) {
  const list = visible(answers);
  const i = list.findIndex((q) => q.id === id);
  return i >= 0 && i < list.length - 1 ? list[i + 1].id : null;
}
export function prevId(id, answers) {
  const list = visible(answers);
  const i = list.findIndex((q) => q.id === id);
  return i > 0 ? list[i - 1].id : null;
}
export function firstOpen(answers) {
  return visible(answers).find((q) => problem(q, answers) || (!q.optional && !isAnswered(q, answers)))?.id || null;
}

export function progress(id, answers) {
  const list = visible(answers);
  const i = Math.max(0, list.findIndex((q) => q.id === id));
  return list.length ? i / list.length : 0;
}

const SECONDS = { single: 5.5, multi: 11, text: 15, info: 10, contact: 15 };
export function estimateSeconds(answers) {
  return visible(answers).reduce((s, q) => s + (q.max ? 18 : SECONDS[q.type] || 8), 15);
}

const SYMBOL = { EUR: '€', RON: 'lei', GBP: '£', AED: 'AED', CHF: 'CHF' };
const LOCALE = { Slovenščina: 'sl-SI', Hrvatski: 'hr-HR', Français: 'fr-FR', Română: 'ro-RO', Italiano: 'it-IT', Español: 'es-ES', English: 'en-GB' };
export const localeOf = (T) => LOCALE[T?.lang] || 'en-GB';
const num = (n, locale) => new Intl.NumberFormat(locale, Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const prefixed = (currency) => currency === 'GBP';
export function money(n, currency, locale = 'en-GB') {
  return prefixed(currency) ? `${SYMBOL[currency]}${num(n, locale)}` : `${num(n, locale)}\u00a0${SYMBOL[currency] || currency}`;
}
export function moneyLabel(kind, code, country, t, locale = 'en-GB') {
  const cur = currencyOf(country);
  const steps = MONEY[kind][cur];
  const n = Number(code.replace(/\D/g, ''));
  if (Number.isNaN(n) || !/^(p|s|ad)\d+$/.test(code)) return null;
  const zeroBased = kind !== 'price';
  if (zeroBased && n === 0) return null;
  const i = n - 1;
  if (i === 0) return t('range.under', { x: money(steps[0], cur, locale) });
  if (i >= steps.length) return t('range.from', { x: money(steps[steps.length - 1], cur, locale) });
  const [a, b] = [steps[i - 1], steps[i] - 1];
  return prefixed(cur)
    ? t('range.between', { a: money(a, cur, locale), b: num(b, locale) })
    : t('range.between', { a: num(a, locale), b: money(b, cur, locale) });
}
export function feeLabel(code, country, t, locale = 'en-GB') {
  const cur = currencyOf(country);
  const pct = FEE_STEPS[code];
  if (!pct) return null;
  const amount = money(Math.round(EXAMPLE_PRICE[cur] * pct * 100) / 100, cur, locale);
  return t(code === 'f30' ? 'fee.from' : 'fee.about', { x: amount, pct: Math.round(pct * 100) });
}
export const examplePrice = (country, locale = 'en-GB') => money(EXAMPLE_PRICE[currencyOf(country)], currencyOf(country), locale);

export const fill = (s, p = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? p[k] : m));
const dig = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
export const translator = (T, fallback) => (path, p) => fill(dig(T, path) ?? (fallback ? dig(fallback, path) : undefined) ?? path, p);
export function labelFor(T, q, code, country) {
  const t = translator(T);
  if (q.money) { const m = moneyLabel(q.money, code, country, t, localeOf(T)); if (m) return m; }
  if (q.fee) { const f = feeLabel(code, country, t, localeOf(T)); if (f) return f; }
  if (q.id === 'C1' && SYSTEM_NAMES[code]) return SYSTEM_NAMES[code];
  return T.o[q.id]?.[code] ?? T.o[q.labelsFrom]?.[code] ?? T.o._[code] ?? null;
}
export function titleFor(T, q, answers, country) {
  const v = q.variant?.(answers);
  const qt = T.q[q.id];
  if (!qt) return null;
  const cur = currencyOf(country);
  const pct = FEE_STEPS[answers?.J8];
  const fee = pct ? money(Math.round(EXAMPLE_PRICE[cur] * pct * 100) / 100, cur, localeOf(T)) : '';
  return fill((v && qt[`t_${v}`]) || qt.t, { price: examplePrice(country, localeOf(T)), fee });
}

export const assignFee = (seed) => FEE_ARMS[Math.floor(rng(`${seed}:J8`)() * FEE_ARMS.length)];

export { QUESTION, QUESTIONS };
