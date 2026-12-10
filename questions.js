export const SURVEY_VERSION = '2026-12-c';

export const LANGS = ['sl', 'hr', 'fr', 'ro', 'it', 'es', 'en'];
export const COUNTRIES = ['SI', 'HR', 'FR', 'RO', 'IT', 'ES', 'AT', 'DE', 'BE', 'CH', 'GB', 'AE', 'RS', 'BA', 'other'];
export const DEFAULT_COUNTRY = { sl: 'SI', hr: 'HR', fr: 'FR', ro: 'RO', it: 'IT', es: 'ES', en: null };
export const currencyOf = (country) => ({ RO: 'RON', GB: 'GBP', AE: 'AED', CH: 'CHF' }[country] || 'EUR');

export const MONEY = {
  price: { EUR: [20, 35, 50, 80, 120], RON: [100, 175, 250, 400, 600], GBP: [20, 30, 45, 70, 100], AED: [80, 150, 200, 350, 500], CHF: [30, 50, 80, 120, 180] },
  soft: { EUR: [20, 40, 70, 120], RON: [100, 200, 350, 600], GBP: [15, 35, 60, 100], AED: [80, 160, 280, 480], CHF: [20, 40, 70, 120] },
  ads: { EUR: [50, 150, 400], RON: [250, 750, 2000], GBP: [40, 130, 350], AED: [200, 600, 1600], CHF: [50, 150, 400] },
};
export const EXAMPLE_PRICE = { EUR: 40, RON: 200, GBP: 35, AED: 150, CHF: 60 };
export const FEE_STEPS = { f5: 0.05, f10: 0.1, f15: 0.15, f20: 0.2, f30: 0.25 };
export const FEE_ARMS = ['f5', 'f10', 'f15', 'f20'];

export const SYSTEMS = {
  SI: ['pricepilot', 'fresha', 'booksy', 'timetailor', 'simplybook', 'anolla', 'sumup', 'salonized', 'square'],
  HR: ['fresha', 'booksy', 'anolla', 'zoyya', 'sredime', 'booker', 'zapisime', 'pricepilot', 'simplybook', 'timetailor'],
  RO: ['mero', 'stailer', 'fresha', 'booksy', 'anolla', 'timetailor', 'tonsor', 'simplybook', 'calendly'],
  FR: ['planity', 'treatwell', 'fresha', 'booksy', 'shortcuts', 'simplybook'],
  IT: ['treatwell', 'fresha', 'wellify', 'shore', 'simplybook'],
  ES: ['booksy', 'treatwell', 'fresha', 'koibox', 'bookitit', 'reservio', 'flowww', 'bewe', 'simplybook'],
  default: ['fresha', 'treatwell', 'booksy', 'vagaro', 'mindbody', 'phorest', 'salonized', 'timely', 'planity', 'shore', 'square', 'simplybook', 'zenoti', 'mangomint'],
};
export const SYSTEM_NAMES = { anolla: 'Anolla', bewe: 'Bewe', bookitit: 'Bookitit', flowww: 'Flowww', koibox: 'Koibox', reservio: 'Reservio', shortcuts: 'Shortcuts', wellify: 'Wellify', booker: 'Booker', booksy: 'Booksy', calendly: 'Calendly', fresha: 'Fresha', mangomint: 'Mangomint', mero: 'MERO',
  mindbody: 'Mindbody', phorest: 'Phorest', planity: 'Planity', pricepilot: 'PricePilot', salonized: 'Salonized', shore: 'Shore', simplybook: 'SimplyBook.me',
  square: 'Square Appointments', sredime: 'SrediMe', stailer: 'Stailer', sumup: 'SumUp Bookings', timely: 'Timely', timetailor: 'TimeTailor', tonsor: 'Tonsor',
  treatwell: 'Treatwell', vagaro: 'Vagaro', zapisime: 'Zapiši me', zenoti: 'Zenoti', zoyya: 'Zoyya' };
export const systemsFor = (country) => [...(SYSTEMS[country] || SYSTEMS.default)].sort((x, y) => SYSTEM_NAMES[x].localeCompare(SYSTEM_NAMES[y])).concat('other');

const COUNT = ['c0', 'c1', 'c3', 'c6', 'c11', 'c21', 'ns'];
const NOSHOW = ['c0', 'c1', 'c3', 'c6', 'c11', 'ns'];
const MODELS = ['subscription', 'pct_all', 'pct_first', 'fixed_fee', 'freemium'];
const IDEAS = ['waitlist', 'free_slots', 'reliable_clients', 'message_assistant', 'booking_link', 'rebooking'];
const FEATURES = ['publish_fast', 'approve_each', 'verified_clients', 'noshow_protection', 'waitlist_auto',
  'calendar_sync', 'story_link', 'reminders', 'reviews', 'team'];

const has = (v, code) => Array.isArray(v) && v.includes(code);
const team = (a) => a.A1 === 'team_one' || a.A1 === 'team_multi';
const softNow = (a) => a.B4 === 'now';
const softPast = (a) => a.B4 === 'past';
const noSoft = (a) => a.B4 === 'past' || a.B4 === 'tried' || a.B4 === 'never';
const lateGap = (a) => !!a.E2 && !!a.E3 && !(a.E2 === 'c0' && a.E3 === 'c0');
const triedToFill = (a) => Array.isArray(a.E6) && a.E6.some((x) => !['nothing', 'other_work'].includes(x));

export const QUESTIONS = [
  { id: 'A1', module: 'A', type: 'single', options: ['solo_salon', 'solo_home', 'solo_rent', 'mobile', 'team_one', 'team_multi', 'employee', 'other'], other: 'other' },
  { id: 'A2', module: 'A', type: 'multi', max: 3, options: ['hair', 'barber', 'nails', 'brows', 'lashes', 'pmu', 'skin', 'makeup', 'massage', 'hair_removal', 'other'], other: 'other' },
  { id: 'A3', module: 'A', type: 'single', show: team, options: ['n2', 'n4', 'n7', 'n11'] },
  { id: 'A4', module: 'A', type: 'single', variant: (a) => (team(a) ? 'team' : null), options: ['w0', 'w10', 'w21', 'w41', 'w71', 'w121', 'ns'] },
  { id: 'A5', module: 'A', type: 'single', options: COUNTRIES, other: 'other', layout: 'compact' },
  { id: 'F4', module: 'F', type: 'text', optional: true },

  { id: 'B1', module: 'B', type: 'multi', options: ['instagram', 'whatsapp', 'messenger', 'sms', 'phone', 'in_person', 'online_booking', 'marketplace', 'email_web', 'other'], other: 'other' },
  { id: 'B3', module: 'B', type: 'single', options: ['t0', 't15', 't30', 't60', 't120', 'someone_else', 'ns'] },
  { id: 'B4', module: 'B', type: 'single', options: ['now', 'past', 'tried', 'never'] },

  { id: 'C1', module: 'C', type: 'single', show: (a) => softNow(a) || softPast(a), options: (a) => systemsFor(a.A5), other: 'other', layout: 'compact', variant: (a) => (softPast(a) ? 'past' : null) },
  { id: 'C3', module: 'C', type: 'single', show: softNow, options: ['s0', 's1', 's2', 's3', 's4', 's5', 'varies', 'dk', 'pnts'], money: 'soft' },
  { id: 'C4', module: 'C', type: 'multi', show: softNow, options: ['online_booking', 'reminders', 'deposits', 'payments', 'waitlist', 'client_notes', 'marketing', 'reports', 'staff', 'marketplace', 'reviews', 'calendar_only'], exclusive: ['calendar_only'] },
  { id: 'C5', module: 'C', type: 'multi', max: 3, show: softNow, shuffle: true, last: ['nothing', 'other'], exclusive: ['nothing'], other: 'other',
    options: ['price', 'unexpected_fees', 'fee_own_clients', 'clients_dont_use', 'too_complex', 'missing_features', 'unreliable_reminders', 'double_bookings', 'support', 'not_local', 'data_export', 'noshows', 'nothing', 'other'] },
  { id: 'C6', module: 'C', type: 'single', show: softNow, options: ['no', 'thought', 'looked', 'decided'] },
  { id: 'C7', module: 'C', type: 'multi', show: (a) => softNow(a) && !!a.C6 && a.C6 !== 'no', shuffle: true, last: ['nothing', 'other'], exclusive: ['nothing'], other: 'other',
    options: ['data_move', 'clients_used', 'setup_time', 'contract', 'no_alternative', 'staff_learning', 'lose_reviews', 'nothing', 'other'] },
  { id: 'C8', module: 'C', type: 'text', show: softNow, optional: true },
  { id: 'C9', module: 'C', type: 'multi', max: 3, show: softPast, shuffle: true, last: ['other'], other: 'other',
    options: ['cost', 'fees', 'clients_didnt_use', 'too_complex', 'lost_control', 'less_personal', 'technical', 'business_changed', 'other'] },

  { id: 'D1', module: 'D', type: 'multi', max: 3, show: (a) => a.B4 === 'tried' || a.B4 === 'never', shuffle: true, last: ['other'], other: 'other',
    options: ['works_fine', 'want_control', 'clients_prefer_msg', 'too_expensive', 'too_complex', 'needs_consultation', 'personal_contact', 'dont_trust', 'never_considered', 'other'] },
  { id: 'D2', module: 'D', type: 'multi', show: noSoft, exclusive: ['none'], options: ['double_booked', 'forgot_to_note', 'missed_message', 'client_forgot', 'after_hours', 'none'] },
  { id: 'D3', module: 'D', type: 'text', show: noSoft, optional: true },

  { id: 'E1', module: 'E', type: 'single', options: COUNT },
  { id: 'E2', module: 'E', type: 'single', options: COUNT, labelsFrom: 'E1' },
  { id: 'E3', module: 'E', type: 'single', options: NOSHOW, labelsFrom: 'E1' },
  { id: 'E4', module: 'E', type: 'single', variant: (a) => (team(a) ? 'team' : null), options: ['u0', 'u10', 'u25', 'u50', 'u51', 'ns'] },
  { id: 'E5', module: 'E', type: 'single', options: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'pnts'], money: 'price' },
  { id: 'E6', module: 'E', type: 'multi', show: lateGap, exclusive: ['nothing'], other: 'other',
    options: ['nothing', 'other_work', 'waitlist', 'messaged_regulars', 'story', 'group_message', 'moved_client', 'system_filled', 'other'] },
  { id: 'E7', module: 'E', type: 'single', show: (a) => lateGap(a) && triedToFill(a), options: ['yes', 'partly', 'no'] },
  { id: 'E8', module: 'E', type: 'single', show: (a) => lateGap(a) && triedToFill(a), options: ['m0', 'm5', 'm15', 'm30', 'ns'] },
  { id: 'E11', module: 'E', type: 'single', options: ['never', 'monthly', 'weekly', 'few_weekly', 'daily', 'ns'] },
  { id: 'E9', module: 'E', type: 'multi', exclusive: ['nothing'], other: 'other',
    options: ['nothing', 'reminders', 'deposit_new', 'deposit_all', 'fee', 'policy', 'stop_client', 'other'] },
  { id: 'E10', module: 'E', type: 'single', options: ['no', 'informal', 'written', 'in_system'] },

  { id: 'F1', module: 'F', type: 'multi', max: 3, shuffle: true, last: ['none', 'other'], exclusive: ['none'], other: 'other',
    options: (a) => ['messages', 'rescheduling', 'noshows', 'empty_slots', 'new_clients', 'retention', 'payments', 'reminding', 'content',
      ...(team(a) ? ['staff'] : []), 'paperwork', 'software', 'none', 'other'] },
  { id: 'F2', module: 'F', type: 'single', show: (a) => Array.isArray(a.F1) && a.F1.length > 1, options: (a) => a.F1 || [], labelsFrom: 'F1' },
  { id: 'F3', module: 'F', type: 'single', show: (a) => Array.isArray(a.F1) && a.F1.length > 0 && !has(a.F1, 'none'), options: ['no', 'changed_way', 'paid_tool', 'paid_person'] },

  { id: 'G1', module: 'G', type: 'multi', max: 3, exclusive: ['no_new'], other: 'other',
    options: ['word_of_mouth', 'instagram', 'tiktok', 'facebook', 'google', 'marketplace', 'walk_in', 'paid_ads', 'collab', 'no_new', 'other'] },
  { id: 'G2', module: 'G', type: 'single', other: 'other', options: ['full', 'times', 'more_clients', 'better_clients', 'less_admin', 'other'] },
  { id: 'G3', module: 'G', type: 'multi', show: (a) => a.G2 === 'times', exclusive: ['no_pattern'],
    options: ['weekday_morning', 'weekday_midday', 'weekday_evening', 'start_of_week', 'weekend', 'seasonal', 'no_pattern'] },
  { id: 'G4', module: 'G', type: 'single', options: ['ad0', 'ad1', 'ad2', 'ad3', 'ad4', 'pnts'], money: 'ads' },
  { id: 'G5', module: 'G', type: 'multi', exclusive: ['none', 'no_free'], options: ['story', 'discount', 'messaged', 'ad', 'none', 'no_free'] },

  { id: 'G6', module: 'G', type: 'multi', max: 3, shuffle: true, last: ['none', 'other'], exclusive: ['none'], other: 'other',
    options: ['discount_hunters', 'unreliable', 'fee_own_clients', 'strangers', 'double_booking', 'another_app', 'cost', 'lose_contact', 'none', 'other'] },

  { id: 'H0', module: 'H', type: 'info' },
  { id: 'H1', module: 'H', type: 'multi', shuffle: true, last: ['none'], exclusive: ['none'], options: [...IDEAS, 'none'] },
  { id: 'H2', module: 'H', type: 'single', show: (a) => Array.isArray(a.H1) && a.H1.filter((x) => x !== 'none').length > 1, options: (a) => a.H1 || [], labelsFrom: 'H1' },
  { id: 'H3', module: 'H', type: 'single', show: (a) => Array.isArray(a.H1) && a.H1.length > 0 && !has(a.H1, 'none'), variant: (a) => (softNow(a) ? 'soft' : null),
    options: (a) => (softNow(a) ? ['alongside_sync', 'alongside_manual', 'replace', 'ns'] : ['first_system', 'only_part', 'ns']) },

  { id: 'I1', module: 'I', type: 'multi', max: 3, shuffle: true, last: ['none'], exclusive: ['none'], options: [...FEATURES, 'none'] },

  { id: 'J1', module: 'J', type: 'single', options: ['never', 'now', 'past'] },
  { id: 'J2', module: 'J', type: 'single', show: (a) => a.J1 === 'now' || a.J1 === 'past', options: ['worth', 'acceptable', 'too_much', 'ns'] },
  { id: 'J3', module: 'J', type: 'single', shuffle: true, last: ['none', 'ns'], options: [...MODELS, 'none', 'ns'] },
  { id: 'J4', module: 'J', type: 'multi', shuffle: true, last: ['none'], exclusive: ['none'], options: [...MODELS, 'none'], labelsFrom: 'J3' },
  { id: 'J7', module: 'J', type: 'single', options: ['yes', 'likely', 'unlikely', 'no'] },
  { id: 'J8', module: 'J', type: 'assign', options: FEE_ARMS },
  { id: 'J6', module: 'J', type: 'single', options: ['same', 'lower', 'nothing', 'ns'] },

  { id: 'Z1', module: 'Z', type: 'single', options: ['city', 'town', 'village'] },

  { id: 'L1', module: 'L', type: 'contact', optional: true, options: ['gift'] },
];

export const QUESTION = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export const MODULES = [...new Set(QUESTIONS.map((q) => q.module))];
export const TEXT_MAX = 600;
export const OTHER_MAX = 80;
