import { useSyncExternalStore } from 'react';
import {
  DEFAULT_TIERS, COMPETITOR_OFFERS, MY_OFFER_META, PICKUP_CODE, OTP_CODE, CUSTOMER,
  PARTS, MAKES, MODELS, commission, fmt2, maskContacts, PROMO_CODES, promoDiscount,
} from './data';
import {
  MOCK_WORKSHOPS, MOCK_CUSTOMERS, MOCK_ACCOUNTS, MOCK_COMPLAINTS, SEED_ACTIVITY, NOTIF_GROUPS,
} from '../admin/adminData';

// ------------------------------------------------------------------
// Tiny global store: both phones + admin read the SAME state.
// ------------------------------------------------------------------
export const initialState = (keep = {}) => ({
  view: 'live',
  lang: 'ar',
  step: 0,
  tiers: DEFAULT_TIERS.map((t) => ({ ...t })),
  timersCfg: { offerHours: 24, showUpHours: 48, autoCancelDays: 7 },
  cust: {
    screen: 'home', tab: 'home', wiz: 0,
    make: null, model: null, year: null, makeOther: '', modelOther: '', partOther: '', oldYears: false,
    registered: false, regName: '', regEmail: '', regLang: null, consentTerms: false, consentWa: false, regTried: false,
    cancelGoOpen: false, cancelReqOpen: false,
    query: '', part: null, answers: {}, notes: '', notesFlag: false,
    photos: 0, regCard: false,
    otp: '', otpVerified: false,
    sort: 'newest', detailId: null, gallery: 0, selectedId: null,
    pay: 'idle', revealed: false,
    rejectOpen: false, rejectReason: null,
    rating: 0, ratingSent: false,
    complaintOpen: false, complaintReason: null, complaintText: '', complaintFlag: false,
    promoInput: '', promo: null, promoError: false,
  },
  request: null,
  offers: [],
  ws: {
    tab: 'new', lang: 'ar', banner: true, paused: false, notifOn: false,
    openReq: null, seen: true,
    form: { price: '', type: 'oem_used', condition: 'excellent', warranty: 14, notes: '', notesFlag: false, photos: 3, partNo: '' },
    sentFor: {},
    pin: '', attempts: 0, locked: false, pinErrKey: 0,
    deal: null, newRating: false, successOpen: false,
    sheet: null, cancelReason: null, skewH: 0,
  },
  complaints: [],
  cancellations: [],
  activity: SEED_ACTIVITY.map((a) => ({ ...a })),
  admin: {
    tab: 'overview', drawer: null, manualApproval: true,
    workshops: MOCK_WORKSHOPS.map((w) => ({ ...w })),
    customers: MOCK_CUSTOMERS.map((c) => ({ ...c })),
    accounts: MOCK_ACCOUNTS.map((a) => ({ ...a, boxes: { ...a.boxes } })),
    complaints: MOCK_COMPLAINTS.map((c) => ({ ...c })),
    notes: {},
  },
  wsReg: null,
  notifs: { customer: null, workshop: null },
  pulse: { customer: 0, workshop: 0 },
  flow: { to: null, key: 0 },
  events: [],
  adminToast: null,
  realerted: false,
  story: { playing: false, beat: -1, done: false },
  ...keep,
});

let state = initialState();
const subs = new Set();
const subscribe = (cb) => { subs.add(cb); return () => subs.delete(cb); };
export const get = () => state;
export function set(u) {
  state = typeof u === 'function' ? u(state) : { ...state, ...u };
  subs.forEach((f) => f());
}
export const useStore = () => useSyncExternalStore(subscribe, get);

const patch = (key) => (p) => set((s) => ({ ...s, [key]: { ...s[key], ...(typeof p === 'function' ? p(s[key]) : p) } }));
export const setCust = patch('cust');
export const setWs = patch('ws');
export const setStory = patch('story');
const setRequest = (p) => set((s) => ({ ...s, request: s.request ? { ...s.request, ...p } : s.request }));
const bumpStep = (n) => set((s) => ({ ...s, step: Math.max(s.step, n) }));

// ---------- timers (all cancellable on reset) ----------
const timers = new Map();
let tid = 0;
// Demo pace: 1 = original speed, higher = slower (gives time to narrate to the client).
export const DEMO_SLOWDOWN = 1.8;
export function later(ms, fn, tag = 'flow') {
  ms *= DEMO_SLOWDOWN;
  const id = ++tid;
  const at = Date.now() + ms;
  const h = setTimeout(() => { timers.delete(id); fn(); }, ms);
  timers.set(id, { h, tag, fn, at });
  return id;
}
export function clearTimers(tag) {
  for (const [id, t] of timers) if (!tag || t.tag === tag) { clearTimeout(t.h); timers.delete(id); }
}
export function flushTimers(tag, n = Infinity) {
  const list = [...timers.entries()].filter(([, t]) => t.tag === tag).sort((a, b) => a[1].at - b[1].at).slice(0, n);
  list.forEach(([id, t]) => { clearTimeout(t.h); timers.delete(id); t.fn(); });
}

// ---------- notifications (push toast + pulse + packet flow + event log) ----------
let nid = 0;
export function notify(to, n) {
  const id = ++nid;
  set((s) => ({
    ...s,
    notifs: { ...s.notifs, [to]: { ...n, id } },
    pulse: { ...s.pulse, [to]: s.pulse[to] + 1 },
    flow: n.silent ? s.flow : { to, key: id },
    events: n.silent ? s.events : [{ id, to, title: n.title, body: n.body, at: Date.now() }, ...s.events].slice(0, 5),
  }));
  later(n.duration || 4200, () => {
    if (get().notifs[to]?.id === id) set((s) => ({ ...s, notifs: { ...s.notifs, [to]: null } }));
  }, 'ui');
}
export const dismissNotif = (to) => set((s) => ({ ...s, notifs: { ...s.notifs, [to]: null } }));
export function adminToast(msg) {
  const id = ++nid;
  set({ adminToast: { msg, id } });
  later(2600, () => { if (get().adminToast?.id === id) set({ adminToast: null }); }, 'ui');
}

// ------------------------------------------------------------------
// Derived helpers
// ------------------------------------------------------------------
export const findOffer = (s, id) => s.offers.find((o) => o.id === id);
export const selectedOffer = (s) => findOffer(s, s.cust.selectedId);
export const dealAmounts = (s, offer = selectedOffer(s)) => {
  if (!offer) return { price: 0, commission: 0, discount: 0, deposit: 0, rest: 0 };
  const com = commission(offer.price, s.tiers);
  const discount = promoDiscount(s.cust.promo, com);
  // deposit = what the customer pays CARVO now; rest = cash to the workshop (unaffected by discounts)
  return { price: offer.price, commission: com, discount, deposit: Math.round((com - discount) * 100) / 100, rest: Math.round((offer.price - com) * 100) / 100 };
};
export function requestLabel(s, lang) {
  const c = s.cust;
  const typed = (v) => (v ? { ar: v, en: v } : null);
  const make = c.make === 'other' ? typed(c.makeOther.trim()) : MAKES.find((m) => m.id === c.make);
  const model = c.make === 'other' || c.model === 'other' ? typed(c.modelOther.trim()) : (MODELS[c.make] || MODELS.default).find((m) => m.id === c.model);
  const part = c.part === 'other' ? typed(c.partOther.trim()) : PARTS.find((p) => p.id === c.part);
  const L = (o) => (o ? o[lang] || o.en : '');
  return { car: [L(make), L(model), c.year].filter(Boolean).join(' '), part: L(part) };
}

// ------------------------------------------------------------------
// Global
// ------------------------------------------------------------------
export function setLang(lang) {
  set((s) => ({ ...s, lang, ws: { ...s.ws, lang } }));
}
export function setView(view) { set({ view }); }
export function resetDemo() {
  clearTimers();
  const s = get();
  state = initialState({ lang: s.lang, view: s.view });
  state.ws.lang = s.lang;
  subs.forEach((f) => f());
}

// ------------------------------------------------------------------
// Customer actions
// ------------------------------------------------------------------
export const custGo = (screen) => setCust({ screen });
export function custTab(tab) { setCust({ tab, screen: tab === 'home' ? 'home' : 'mine' }); }
export function startWizard() {
  if (get().request) return custGo('offers');
  setCust({ screen: 'wizard', wiz: 0 });
}
export const pickMake = (make) => setCust((c) => ({ make, model: c.make === make ? c.model : null, year: c.make === make ? c.year : null, modelOther: c.make === make ? c.modelOther : '' }));
export const setCustField = (p) => setCust(p);
export const pickModel = (model) => setCust({ model });
export const pickYear = (year) => setCust({ year });
export const setQuery = (query) => setCust({ query });
export const pickPart = (part) => setCust({ part, answers: {} });
export const answer = (q, v) => setCust((c) => ({ answers: { ...c.answers, [q]: v } }));
export const setCustNotes = (raw) => { const m = maskContacts(raw); setCust({ notes: m.text, notesFlag: m.flagged }); };
export const addPhoto = () => setCust((c) => ({ photos: Math.min(c.photos + 1, 4) }));
export const removePhoto = () => setCust((c) => ({ photos: Math.max(c.photos - 1, 0) }));
export const toggleRegCard = () => setCust((c) => ({ regCard: !c.regCard }));
export const wizBack = () => setCust((c) => (c.wiz === 0 ? { screen: 'home' } : { wiz: c.wiz - 1 }));
export const wizNext = () => setCust((c) => ({ wiz: Math.min(c.wiz + 1, 3) }));

export function submitWizard() {
  setCust({ screen: 'otp', otp: '', otpVerified: false });
  later(700, () => notify('customer', {
    kind: 'whatsapp',
    title: { ar: 'واتساب · CARVO', en: 'WhatsApp · CARVO' },
    body: { ar: `رمز التحقق الخاص بك: ${OTP_CODE}`, en: `Your verification code: ${OTP_CODE}` },
    silent: true, duration: 2600,
  }));
  OTP_CODE.split('').forEach((_, i) => later(1100 + i * 220, () => {
    if (get().cust.screen === 'otp') setCust({ otp: OTP_CODE.slice(0, i + 1) });
  }));
  later(2100, () => { if (get().cust.screen === 'otp') setCust({ otpVerified: true }); });
  later(3000, () => { if (get().cust.screen === 'otp') afterOtp(); });
}
// 3.1: new customers register (name + language required, email optional, consents) before the request is sent
export function afterOtp() {
  if (get().cust.registered) return sendRequest();
  setCust({ screen: 'register', regTried: false });
}
export const regValid = (c) => c.regName.trim().length >= 2 && !!c.regLang && c.consentTerms && (!c.regEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.regEmail));
export function submitRegistration() {
  const c = get().cust;
  if (!regValid(c)) { setCust({ regTried: true }); return; }
  setCust({ registered: true });
  const name = c.regName.trim();
  set((s) => ({ ...s, admin: { ...s.admin, customers: [{ id: 'U-2210', name, phone: CUSTOMER.phone, email: c.regEmail.trim(), lang: c.regLang, status: 'active', joined: Date.now(), last: Date.now(), deals: 0, cancels: [], live: true, consents: { terms: true, wa: c.consentWa, at: Date.now() } }, ...s.admin.customers] } }));
  logActivity('النظام', `تسجيل عميل جديد: ${name} — موافقة على الشروط والخصوصية${c.consentWa ? ' ورسائل الواتساب' : ''}`, `New customer registered: ${name} — accepted terms & privacy${c.consentWa ? ' and WhatsApp messages' : ''}`);
  sendRequest();
}
export const custName = (s) => s.cust.regName.trim() || CUSTOMER.ar;

function requestIdFor(n) { return `P-${125 + n}`; }

export function sendRequest() {
  const s = get();
  if (s.request && !['refunded', 'cancelled'].includes(s.request.status)) return;
  const round = s.request ? s.request.round + 1 : 0;
  const id = requestIdFor(round);
  const label = requestLabel(s, 'ar');
  const labelEn = requestLabel(s, 'en');
  set((st) => ({
    ...st,
    request: { id, round, status: 'pending', createdAt: Date.now(), car: { ar: label.car, en: labelEn.car }, part: { ar: label.part, en: labelEn.part }, answers: st.cust.answers, photos: Math.max(st.cust.photos, 1) },
    offers: [],
    cust: { ...st.cust, screen: 'offers', sort: 'newest', detailId: null, selectedId: null, pay: 'idle', revealed: false, rejectOpen: false, rejectReason: null, rating: 0, ratingSent: false, promoInput: '', promo: null, promoError: false },
    ws: { ...st.ws, seen: false, deal: null, pin: '', attempts: 0, locked: false, successOpen: false, newRating: false, openReq: null, sheet: null, cancelReason: null, skewH: 0, form: { ...st.ws.form, price: '', notes: '', notesFlag: false, partNo: '' } },
  }));
  set({ step: 1 });
  logActivity('النظام', `طلب جديد ${id}: ${label.part} — ${label.car}`, `New request ${id}: ${labelEn.part} — ${labelEn.car}`);
  notify('workshop', {
    title: { ar: `طلب جديد ${id}`, en: `New request ${id}`, ur: `نئی درخواست ${id}` },
    body: { ar: `${label.car} · ${label.part} — قدّم عرضك الآن`, en: `${labelEn.car} · ${labelEn.part} — send your offer`, ur: `${labelEn.car} · ${labelEn.part}` },
    go: () => { setWs({ tab: 'new', seen: true }); },
  });
  COMPETITOR_OFFERS.forEach((o) => later(o.delay, () => addOffer({ ...o }), 'offers'));
}

function addOffer(o) {
  const s = get();
  if (!s.request || s.request.status !== 'pending' || s.offers.some((x) => x.id === o.id)) return;
  const offer = { ...o, n: s.offers.length + 1, arrivedAt: Date.now(), expiresAt: Date.now() + (s.timersCfg.offerHours * 3600 - 48) * 1000 };
  set((st) => ({ ...st, offers: [...st.offers, offer] }));
  bumpStep(2);
  notify('customer', {
    title: { ar: `عرض جديد على طلبك ${s.request.id}`, en: `New offer on ${s.request.id}` },
    body: { ar: `عرض ${offer.n} · ${o.id} — ${o.price} ريال`, en: `Offer ${offer.n} · ${o.id} — QAR ${o.price}` },
    go: () => custGo('offers'),
  });
}

export const setSort = (sort) => setCust({ sort });
export function openOffer(id) { setCust({ screen: 'offer', detailId: id, gallery: 0 }); bumpStep(3); }
export const setGallery = (gallery) => setCust({ gallery });
export function chooseOffer(id) { setCust({ selectedId: id, screen: 'payment', pay: 'idle' }); bumpStep(4); }
export const setPromoInput = (v) => setCust({ promoInput: v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16), promoError: false });
export function applyPromo() {
  const code = get().cust.promoInput.trim();
  if (!code) return;
  if (PROMO_CODES[code]) setCust({ promo: code, promoError: false });
  else setCust({ promo: null, promoError: true });
}
export const removePromo = () => setCust({ promo: null, promoInput: '', promoError: false });
export const payStart = () => setCust({ pay: 'sheet' });
export const payCancel = () => setCust({ pay: 'idle' });
export function payConfirm() {
  if (get().cust.pay !== 'sheet') return;
  setCust({ pay: 'faceid' });
  later(1300, () => setCust({ pay: 'done' }));
  later(2700, () => reveal());
}

export function reveal() {
  const s = get();
  if (!s.request || s.request.status === 'confirmed' || s.request.status === 'completed') return;
  const offer = selectedOffer(s);
  if (!offer) return;
  const { rest } = dealAmounts(s, offer);
  setRequest({ status: 'confirmed', confirmedAt: Date.now() });
  setCust({ screen: 'reveal', pay: 'done', revealed: false });
  setWs({ deal: { reqId: s.request.id, offerId: offer.id, price: offer.price, rest, status: 'confirmed', confirmedAt: Date.now(), pickupReported: false }, pin: '', attempts: 0, locked: false, sheet: null, skewH: 0 });
  bumpStep(5);
  later(1100, () => setCust({ revealed: true }));
  notify('workshop', {
    tone: 'success',
    title: { ar: `صفقة مؤكدة ${s.request.id} ✓`, en: `Deal confirmed ${s.request.id} ✓`, ur: `سودا پکا ${s.request.id} ✓` },
    body: { ar: `العميل: ${CUSTOMER.ar} — استلم منه نقداً ${fmt2(rest)} ريال`, en: `Customer: ${CUSTOMER.en} — collect QAR ${fmt2(rest)} cash`, ur: `گاہک: ${CUSTOMER.en} — نقد ${fmt2(rest)} QAR` },
    go: () => setWs({ tab: 'prep' }),
    duration: 5200,
  });
}

// rejection branch
export const openReject = () => setCust({ rejectOpen: true, rejectReason: null });
export const closeReject = () => setCust({ rejectOpen: false });
export const pickReason = (r) => setCust({ rejectReason: r });
export const REJECT_REASONS = [
  { id: 'mismatch', ar: 'غير مطابقة للصور أو معيبة', en: 'Not as pictured or defective' },
  { id: 'mind', ar: 'غيّرت رأيي', en: 'I changed my mind' },
  { id: 'overprice', ar: 'طلبت الورشة أكثر من الباقي', en: 'Workshop asked for more than the balance' },
];
export function confirmReject() {
  const s = get();
  if (custCancelFrozen(s) || !s.cust.rejectReason) return;
  const reason = REJECT_REASONS.find((r) => r.id === s.cust.rejectReason);
  setRequest({ status: 'refunded' });
  setCust({ rejectOpen: false, screen: 'refund' });
  setWs((w) => ({ deal: w.deal ? { ...w.deal, status: 'cancelled', reason } : null }));
  setRequest({ cancelBy: 'customer', cancelReason: reason });
  logCancellation(s, 'customer', reason);
  if (reason.id === 'overprice') {
    set((st) => ({ ...st, complaints: [{ id: `C-${201 + st.complaints.length}`, reqId: s.request.id, reason, text: '', at: Date.now(), auto: true }, ...st.complaints] }));
  }
  notify('workshop', {
    tone: 'danger',
    title: { ar: `ألغى العميل الصفقة ${s.request.id}`, en: `Customer cancelled ${s.request.id}`, ur: `گاہک نے منسوخ کیا ${s.request.id}` },
    body: { ar: `السبب: ${reason.ar} — يُرد العربون للعميل`, en: `Reason: ${reason.en} — deposit refunded` },
    go: () => setWs({ tab: 'prep' }),
  });
}
export function resendRequest() { sendRequest(); }

// Q-13: cancel for free before paying the deposit
export const openCancelReq = () => setCust({ cancelReqOpen: true });
export const closeCancelReq = () => setCust({ cancelReqOpen: false });
export function cancelRequestFree() {
  const s = get();
  if (!s.request || s.request.status !== 'pending') return;
  clearTimers('offers');
  setRequest({ status: 'cancelled_free' });
  setCust({ cancelReqOpen: false, screen: 'home' });
  logActivity(custName(s), `إلغاء الطلب ${s.request.id} قبل الدفع`, `Cancelled ${s.request.id} before payment`);
}

// Q-14 + Q-19: «إلغاء قبل الذهاب» after paying, with a warning and Go back / Confirm
export const custCancelFrozen = (s) => s.ws.locked || !!s.ws.deal?.pickupReported;
export const openCancelGo = () => { if (!custCancelFrozen(get())) setCust({ cancelGoOpen: true }); };
export const closeCancelGo = () => setCust({ cancelGoOpen: false });
export function custCancelBeforeGo() {
  const s = get();
  if (custCancelFrozen(s) || s.request?.status !== 'confirmed') return;
  const reason = { ar: 'إلغاء قبل الذهاب', en: 'Cancelled before going', ur: 'جانے سے پہلے منسوخ' };
  setRequest({ status: 'refunded', cancelBy: 'customer', cancelReason: reason });
  setCust({ cancelGoOpen: false, screen: 'refund' });
  setWs((w) => ({ deal: w.deal ? { ...w.deal, status: 'cancelled', reason } : null, sheet: null }));
  logCancellation(s, 'customer', reason);
  notify('workshop', {
    tone: 'danger',
    title: { ar: `ألغى العميل الصفقة ${s.request.id}`, en: `Customer cancelled ${s.request.id}`, ur: `گاہک نے منسوخ کیا ${s.request.id}` },
    body: { ar: `${reason.ar} — يُرد العربون للعميل`, en: `${reason.en} — deposit refunded` },
    go: () => setWs({ tab: 'prep' }),
  });
}

export function setRating(n) { setCust({ rating: n }); }
export function sendRating() {
  const s = get();
  if (!s.cust.rating || s.cust.ratingSent) return;
  setCust({ ratingSent: true });
  setWs({ newRating: true });
  const stars = '★'.repeat(s.cust.rating);
  notify('workshop', {
    tone: 'gold',
    title: { ar: `تقييم جديد ${stars}`, en: `New rating ${stars}`, ur: `نئی ریٹنگ ${stars}` },
    body: { ar: `${CUSTOMER.ar} قيّم صفقة ${s.request?.id} بـ ${s.cust.rating} من 5 نجوم`, en: `${CUSTOMER.en} rated ${s.request?.id} ${s.cust.rating} of 5 stars` },
    go: () => setWs({ tab: 'history' }),
  });
}

// ------------------------------------------------------------------
// Workshop actions
// ------------------------------------------------------------------
export function wsSetTab(tab) {
  setWs((w) => ({ tab, openReq: tab === 'new' ? w.openReq : null, seen: tab === 'new' ? true : w.seen }));
  if (tab === 'prep' && get().ws.deal?.status === 'confirmed') bumpStep(6);
}
export const wsOpenRequest = (id) => setWs({ openReq: id, seen: true, tab: 'new' });
export const wsCloseRequest = () => setWs({ openReq: null });
export const wsForm = (p) => setWs((w) => ({ form: { ...w.form, ...p } }));
export function wsSetNotes(raw) { const m = maskContacts(raw); wsForm({ notes: m.text, notesFlag: m.flagged }); }
export function wsSetLang(lang) { setWs({ lang }); }

// 3.5: part number skips the text filter but rejects anything shaped like a Qatari mobile number
export function partNoLooksLikePhone(v) {
  let d = (v || '').replace(/[\s-]/g, '').replace(/^\+/, '');
  if (d.startsWith('974')) d = d.slice(3);
  return /^[3567]\d{7}$/.test(d);
}
export function wsSubmitOffer() {
  const s = get();
  const price = Number(s.ws.form.price);
  if (!price || !s.ws.openReq || partNoLooksLikePhone(s.ws.form.partNo)) return;
  const reqId = s.ws.openReq;
  setWs((w) => ({ sentFor: { ...w.sentFor, [reqId]: price } }));
  if (s.request && reqId === s.request.id) {
    const f = s.ws.form;
    addOffer({
      ...MY_OFFER_META, price, type: f.type, condition: f.condition, warranty: f.warranty, photos: f.photos, partNo: f.partNo.trim(),
      note: f.notes ? { ar: f.notes, en: f.notes } : { ar: 'القطعة مفحوصة وجاهزة للتسليم فوراً', en: 'Tested and ready for immediate pickup' },
    });
  }
}

export function wsPinPress(d) {
  const s = get();
  if (!s.ws.deal || s.ws.deal.status !== 'confirmed' || s.ws.locked || s.ws.pin.length >= 4) return;
  bumpStep(6);
  const pin = s.ws.pin + d;
  setWs({ pin });
  if (pin.length === 4) later(350, () => checkPin(pin), 'flow');
}
export const wsPinDel = () => setWs((w) => ({ pin: w.pin.slice(0, -1) }));

function checkPin(pin) {
  const s = get();
  if (pin === PICKUP_CODE) return complete();
  const attempts = s.ws.attempts + 1;
  const locked = attempts >= 5;
  setWs((w) => ({ pin: '', attempts, locked, lockedAt: locked ? Date.now() : null, pinErrKey: w.pinErrKey + 1 }));
  if (locked) {
    notify('customer', {
      tone: 'danger',
      title: { ar: 'تم قفل إدخال الكود مؤقتاً', en: 'Code entry locked' },
      body: { ar: '5 محاولات خاطئة من الورشة — الإلغاء مجمّد لمدة ساعة لحمايتك', en: '5 wrong attempts by the workshop — cancellation frozen for 1 hour' },
      go: () => custGo('reveal'),
    });
  }
}
export const wsUnlock = () => setWs({ locked: false, attempts: 0, pin: '' });

export function complete() {
  const s = get();
  if (!s.request || s.request.status === 'completed') return;
  setRequest({ status: 'completed', completedAt: Date.now() });
  setWs((w) => ({ pin: PICKUP_CODE, deal: w.deal ? { ...w.deal, status: 'completed' } : w.deal, successOpen: true, sheet: null }));
  setCust({ screen: 'receipt', rejectOpen: false, complaintOpen: false });
  bumpStep(7);
  notify('customer', {
    tone: 'success',
    title: { ar: 'اكتملت الصفقة ✓', en: 'Deal completed ✓' },
    body: { ar: `استلمت قطعتك من ${'ورشة النور'} — قيّم تجربتك`, en: 'You picked up your part — rate your experience' },
  });
}
export const wsCloseSuccess = () => setWs({ successOpen: false, tab: 'history' });

// ------------------------------------------------------------------
// Admin
// ------------------------------------------------------------------
export function setTier(i, key, val) {
  set((s) => ({ ...s, tiers: s.tiers.map((t, j) => (j === i ? { ...t, [key]: val === '' ? '' : Number(val) } : t)) }));
}
export function setTimerCfg(key, val) { set((s) => ({ ...s, timersCfg: { ...s.timersCfg, [key]: Number(val) } })); }
export function realert() { set({ realerted: true }); }
// Q-18: after the workshop presses «العميل استلم القطعة», admin calls the customer and decides — reason is mandatory
export function adminResolvePickup(received, reasonText) {
  const s = get();
  const reasonTxt = (reasonText || '').trim();
  if (!s.ws.deal?.pickupReported || s.request?.status !== 'confirmed' || !reasonTxt) return false;
  const id = s.request.id;
  if (received) {
    setWs((w) => ({ deal: { ...w.deal, closedByAdmin: true } }));
    complete();
    logActivity(ADMIN_USER, `إكمال الصفقة ${id} يدوياً — ${reasonTxt}`, `Manually completed ${id} — ${reasonTxt}`, 'صفقة مؤكدة', 'مكتملة');
    adminToast(tx2(s, `تم إكمال ${id} يدوياً`, `${id} completed manually`));
  } else {
    const reason = { ar: 'لم يستلم العميل القطعة (بلاغ ورشة غير صحيح)', en: 'Customer did not receive the part (false workshop report)', ur: 'گاہک کو پرزہ نہیں ملا' };
    setRequest({ status: 'cancelled', cancelBy: 'admin', cancelReason: reason });
    setWs((w) => ({ deal: { ...w.deal, status: 'ws_cancelled', reason } }));
    setCust({ screen: 'cancelled' });
    logCancellation(s, 'admin', reason);
    logActivity(ADMIN_USER, `إلغاء الصفقة ${id} واسترداد العربون — ${reasonTxt}`, `Cancelled ${id} and refunded — ${reasonTxt}`, 'صفقة مؤكدة', 'ملغاة');
    notify('customer', { tone: 'danger', title: { ar: `أُلغيت الصفقة ${id}`, en: `Deal ${id} cancelled` }, body: { ar: 'قررت الإدارة إلغاء الصفقة — يُرد لك العربون كاملاً', en: 'CARVO admin cancelled the deal — full deposit refund' }, go: () => custGo('cancelled') });
    adminToast(tx2(s, `تم إلغاء ${id} واسترداد العربون`, `${id} cancelled and refunded`));
  }
  return true;
}
const tx2 = (s, ar, en) => (s.lang === 'ar' ? ar : en);

// ------------------------------------------------------------------
// Workshop: cancel deal (Q-16), no-show cancel (Q-17), customer picked up (3.9, Q-18)
// ------------------------------------------------------------------
export const WS_CANCEL_REASONS = [
  { id: 'sold', ar: 'بيعت القطعة', en: 'The part was sold', ur: 'پرزہ بک گیا' },
  { id: 'defect', ar: 'وجدت فيها عيباً', en: 'Found a defect in it', ur: 'اس میں خرابی ملی' },
  { id: 'other', ar: 'أخرى', en: 'Other', ur: 'دیگر' },
];
export const wsOpenSheet = (sheet) => setWs({ sheet, cancelReason: null });
export const wsCloseSheet = () => setWs({ sheet: null });
export const wsPickCancelReason = (cancelReason) => setWs({ cancelReason });
export const wsSkip48h = () => setWs((w) => ({ skewH: w.skewH + get().timersCfg.showUpHours }));
export const noShowReadyAt = (s) => (s.ws.deal?.confirmedAt || 0) + s.timersCfg.showUpHours * 3600000 - s.ws.skewH * 3600000;

function logCancellation(s, by, reason) {
  const afterMin = s.ws.deal?.confirmedAt ? Math.max(1, Math.round((Date.now() - s.ws.deal.confirmedAt) / 60000 + s.ws.skewH * 60)) : null;
  set((st) => ({ ...st, cancellations: [{ id: s.request.id, by, reason, at: Date.now(), afterMin, cust: custName(st), ws: 'ورشة النور لقطع الغيار' }, ...st.cancellations] }));
  const who = { customer: custName(s), workshop: 'ورشة النور', noshow: 'ورشة النور', admin: ADMIN_USER }[by] || by;
  logActivity(who, `إلغاء الصفقة ${s.request.id} — ${reason.ar}`, `Deal ${s.request.id} cancelled — ${reason.en}`, 'صفقة مؤكدة', 'ملغاة · مستردة');
}

// ------------------------------------------------------------------
// Activity log (9.2) — never edited or deleted
// ------------------------------------------------------------------
export const ADMIN_USER = 'علي';
export function logActivity(by, ar, en, from, to) {
  set((st) => ({ ...st, activity: [{ at: Date.now(), by, ar, en, from, to }, ...st.activity] }));
}

export function wsCancelDeal() {
  const s = get();
  const reason = WS_CANCEL_REASONS.find((r) => r.id === s.ws.cancelReason);
  if (!reason || s.ws.deal?.status !== 'confirmed') return;
  setRequest({ status: 'cancelled', cancelBy: 'workshop', cancelReason: reason });
  setWs((w) => ({ sheet: null, deal: { ...w.deal, status: 'ws_cancelled', reason } }));
  setCust({ screen: 'cancelled', rejectOpen: false, complaintOpen: false });
  logCancellation(s, 'workshop', reason);
  notify('customer', {
    tone: 'danger',
    title: { ar: `ألغت الورشة الصفقة ${s.request.id}`, en: `Workshop cancelled ${s.request.id}` },
    body: { ar: `السبب: ${reason.ar} — يُرد لك العربون كاملاً`, en: `Reason: ${reason.en} — your deposit is fully refunded` },
    go: () => custGo('cancelled'),
  });
}

export function wsCancelNoShow() {
  const s = get();
  if (s.ws.deal?.status !== 'confirmed' || Date.now() < noShowReadyAt(s)) return;
  const reason = { ar: `لم يحضر العميل خلال ${s.timersCfg.showUpHours} ساعة`, en: `Customer did not show up within ${s.timersCfg.showUpHours}h`, ur: `گاہک ${s.timersCfg.showUpHours} گھنٹے میں نہیں آیا` };
  setRequest({ status: 'cancelled', cancelBy: 'noshow', cancelReason: reason });
  setWs((w) => ({ sheet: null, deal: { ...w.deal, status: 'noshow', reason } }));
  setCust({ screen: 'cancelled', rejectOpen: false, complaintOpen: false });
  logCancellation(s, 'noshow', reason);
  notify('customer', {
    tone: 'danger',
    title: { ar: `أُلغي حجزك ${s.request.id}`, en: `Reservation ${s.request.id} cancelled` },
    body: { ar: `ألغت الورشة الحجز لعدم الحضور خلال ${s.timersCfg.showUpHours} ساعة — يُرد لك العربون كاملاً`, en: `The workshop cancelled because you didn't come within ${s.timersCfg.showUpHours}h — full deposit refund` },
    go: () => custGo('cancelled'),
  });
}

export function wsReportPickup() {
  const s = get();
  if (s.ws.deal?.status !== 'confirmed' || s.ws.deal.pickupReported) return;
  setWs((w) => ({ sheet: null, deal: { ...w.deal, pickupReported: true, reportedAt: Date.now() } }));
  setCust({ rejectOpen: false, cancelGoOpen: false });
  logActivity('ورشة النور', `أبلغت أن العميل استلم القطعة ${s.request.id} بدون كود`, `Reported customer picked up ${s.request.id} without code`);
  notify('customer', {
    title: { ar: `الطلب ${s.request.id}`, en: `Request ${s.request.id}` },
    body: { ar: 'أبلغت الورشة أنك استلمت القطعة، وستتواصل معك الإدارة للتأكد', en: 'The workshop reports you picked up the part — CARVO will contact you to confirm' },
    go: () => custGo('reveal'),
  });
}

// ------------------------------------------------------------------
// Customer complaint (3.10) — tied to the request number
// ------------------------------------------------------------------
export const COMPLAINT_REASONS = [
  { id: 'part', ar: 'مشكلة في القطعة', en: 'Problem with the part' },
  { id: 'workshop', ar: 'مشكلة مع الورشة', en: 'Problem with the workshop' },
  { id: 'pickup', ar: 'لم أستلم القطعة', en: "I didn't receive the part" },
  { id: 'payment', ar: 'مشكلة في الدفع أو العربون', en: 'Payment or deposit issue' },
  { id: 'other', ar: 'أخرى', en: 'Other' },
];
export const openComplaint = () => setCust({ complaintOpen: true, complaintReason: null, complaintText: '', complaintFlag: false });
export const closeComplaint = () => setCust({ complaintOpen: false });
export const pickComplaintReason = (complaintReason) => setCust({ complaintReason });
export const setComplaintText = (raw) => { const m = maskContacts(raw); setCust({ complaintText: m.text, complaintFlag: m.flagged }); };
export function submitComplaint() {
  const s = get();
  const reason = COMPLAINT_REASONS.find((r) => r.id === s.cust.complaintReason);
  if (!reason || !s.request) return;
  const id = `C-${201 + s.complaints.length}`;
  set((st) => ({ ...st, complaints: [{ id, reqId: st.request.id, reason, text: st.cust.complaintText, at: Date.now() }, ...st.complaints] }));
  setCust({ complaintOpen: false });
  logActivity(custName(s), `شكوى جديدة ${id} على الطلب ${s.request.id}: ${reason.ar}`, `New complaint ${id} on ${s.request.id}: ${reason.en}`);
  notify('customer', {
    tone: 'success',
    title: { ar: `تم تسجيل شكواك ${id}`, en: `Complaint ${id} received` },
    body: { ar: `مرتبطة بالطلب ${s.request.id} — سيتواصل معك فريق CARVO`, en: `Linked to ${s.request.id} — the CARVO team will contact you` },
    silent: true, duration: 3200,
  });
}

// ------------------------------------------------------------------
// Admin screens (7.2)
// ------------------------------------------------------------------
const setAdmin = patch('admin');
export const adminTab = (tab) => setAdmin({ tab, drawer: null });
export const openDrawer = (type, id) => setAdmin({ drawer: { type, id } });
export const closeDrawer = () => setAdmin({ drawer: null });
const aT = (ar, en) => tx2(get(), ar, en);

// internal notes: author + time, newest first, never edited or deleted
export function addNote(key, text) {
  const t = (text || '').trim();
  if (!t) return;
  setAdmin((a) => ({ notes: { ...a.notes, [key]: [{ by: ADMIN_USER, at: Date.now(), text: t }, ...(a.notes[key] || [])] } }));
  logActivity(ADMIN_USER, `ملاحظة داخلية على ${key}`, `Internal note on ${key}`);
}

const ST_AR = { pending: 'قيد المراجعة', active: 'نشط', suspended: 'موقوف', banned: 'محظور' };
// approve / suspend / ban / reactivate (Q-29) — reason required for suspend & ban
export function setAccountStatus(kind, id, status, reason = '') {
  const list = kind === 'ws' ? 'workshops' : 'customers';
  const item = get().admin[list].find((x) => x.id === id);
  if (!item) return false;
  if ((status === 'suspended' || status === 'banned') && !reason.trim()) return false;
  setAdmin((a) => ({ [list]: a[list].map((x) => (x.id === id ? { ...x, status, statusReason: reason.trim() || undefined, isNew: status === 'active' ? x.isNew : x.isNew } : x)) }));
  const name = kind === 'ws' ? item.ar : item.name;
  const verb = { active: item.status === 'pending' ? 'الموافقة على' : 'إعادة تفعيل', suspended: 'إيقاف', banned: 'حظر' }[status];
  const verbEn = { active: item.status === 'pending' ? 'Approved' : 'Reactivated', suspended: 'Suspended', banned: 'Banned' }[status];
  logActivity(ADMIN_USER, `${verb} ${kind === 'ws' ? 'الورشة' : 'العميل'} ${id} (${name})${reason ? ` — ${reason}` : ''}`, `${verbEn} ${kind === 'ws' ? 'workshop' : 'customer'} ${id}${reason ? ` — ${reason}` : ''}`, ST_AR[item.status], ST_AR[status]);
  adminToast(aT(`تم ${verb} ${name}`, `${verbEn} ${name}`));
  if (kind === 'ws' && get().wsReg?.id === id) set((s) => ({ ...s, wsReg: { ...s.wsReg, status } }));
  return true;
}
// 3.2 / Q-28: review an uploaded renewed commercial registration
export function acceptNewCr(id) {
  setAdmin((a) => ({ workshops: a.workshops.map((x) => (x.id === id ? { ...x, newDoc: false, crExpiry: '2027-12-20' } : x)) }));
  logActivity(ADMIN_USER, `قبول السجل التجاري الجديد للورشة ${id}`, `Accepted renewed commercial registration for ${id}`, '2026-12-20', '2027-12-20');
  adminToast(aT('تم قبول السجل الجديد — عادت الطلبات للورشة', 'Renewed CR accepted — requests resume'));
}
export function setManualApproval(on) {
  setAdmin({ manualApproval: on });
  logActivity(ADMIN_USER, 'تعديل الإعداد «الموافقة اليدوية على الورش الجديدة»', 'Changed setting “Manual approval of new workshops”', on ? 'مقفلة' : 'مفعّلة', on ? 'مفعّلة' : 'مقفلة');
}
export function replyComplaint(id, text) {
  const t = (text || '').trim();
  if (!t) return;
  const live = get().complaints.some((c) => c.id === id);
  if (live) set((s) => ({ ...s, complaints: s.complaints.map((c) => (c.id === id ? { ...c, st: 'closed', reply: t, replyBy: ADMIN_USER } : c)) }));
  else setAdmin((a) => ({ complaints: a.complaints.map((c) => (c.id === id ? { ...c, st: 'closed', reply: t, replyBy: ADMIN_USER } : c)) }));
  logActivity(ADMIN_USER, `الرد على الشكوى ${id} وإغلاقها`, `Replied to and closed complaint ${id}`, 'جديدة', 'مغلقة');
}

// 2.2 admin accounts + the three notification boxes
const GROUP_AR = Object.fromEntries(NOTIF_GROUPS.map((g) => [g.id, g.ar]));
export function toggleBox(accId, group) {
  const { accounts } = get().admin;
  const acc = accounts.find((a) => a.id === accId);
  if (!acc) return;
  if (acc.gm && group === 'late') { adminToast(aT('هذا المربع مفعّل ومقفل دائماً للمدير العام', 'Always on and locked for the general manager')); return; }
  const turningOff = acc.boxes[group];
  if (turningOff && accounts.filter((a) => a.status === 'active' && a.boxes[group]).length <= 1) {
    adminToast(aT(`لا يمكن إزالة آخر مستلم من «${GROUP_AR[group]}»`, 'Cannot remove the last recipient of this group')); return;
  }
  setAdmin((a) => ({ accounts: a.accounts.map((x) => (x.id === accId ? { ...x, boxes: { ...x.boxes, [group]: !turningOff } } : x)) }));
  logActivity(ADMIN_USER, `تعديل مربع «${GROUP_AR[group]}» لحساب ${acc.name}`, `Changed “${group}” box for ${acc.name}`, turningOff ? 'مفعّل' : 'غير مفعّل', turningOff ? 'غير مفعّل' : 'مفعّل');
}
export function createAccount({ name, phone, email }) {
  if (!name?.trim() || !phone?.trim()) return false;
  const id = `A-${get().admin.accounts.length + 1}`;
  setAdmin((a) => ({ accounts: [...a.accounts, { id, name: name.trim(), role: { ar: 'شريك', en: 'Partner' }, phone: phone.trim(), email: (email || '').trim(), status: 'active', boxes: { finance: false, ops: false, late: false }, joined: Date.now() }] }));
  logActivity(ADMIN_USER, `إنشاء حساب إدارة: ${name.trim()}`, `Created admin account: ${name.trim()}`);
  adminToast(aT('تم إنشاء الحساب', 'Account created'));
  return true;
}
export function toggleAccountActive(accId) {
  const { accounts } = get().admin;
  const acc = accounts.find((a) => a.id === accId);
  if (!acc || acc.gm) return;
  if (acc.status === 'active') {
    const sole = NOTIF_GROUPS.find((g) => acc.boxes[g.id] && accounts.filter((a) => a.status === 'active' && a.boxes[g.id]).length <= 1);
    if (sole) { adminToast(aT(`${acc.name} هو المستلم الوحيد في «${sole.ar}» — عيّن بديلاً أولاً`, `${acc.name} is the only recipient of a group — assign another first`)); return; }
  }
  const status = acc.status === 'active' ? 'suspended' : 'active';
  setAdmin((a) => ({ accounts: a.accounts.map((x) => (x.id === accId ? { ...x, status } : x)) }));
  logActivity(ADMIN_USER, `${status === 'suspended' ? 'إيقاف' : 'إعادة تفعيل'} حساب الإدارة ${acc.name}`, `${status === 'suspended' ? 'Suspended' : 'Reactivated'} admin account ${acc.name}`, ST_AR[acc.status], ST_AR[status]);
}

// ------------------------------------------------------------------
// Workshop self-registration (3.2)
// ------------------------------------------------------------------
export const EMPTY_WS_REG = {
  step: 0, tried: false, status: null, id: null,
  name: '', owner: '', cr: '', crFile: false, crExpiry: '',
  loc: null, mapsUrl: '', locating: false, locError: false, zone: '', street: '', building: '',
  phone: '', whatsapp: '', email: '', hours: 'السبت – الخميس · 7:00 ص – 9:00 م', dayOff: 'الجمعة',
  specialties: [], makes: [], makeQuery: '',
  lang: 'ar', storefront: false, loginPhone: '', password: '', agreement: false,
};
export const openWsReg = () => set((s) => ({ ...s, wsReg: { ...EMPTY_WS_REG } }));
export const closeWsReg = () => set((s) => ({ ...s, wsReg: null }));
export const wsRegSet = (p) => set((s) => ({ ...s, wsReg: { ...s.wsReg, ...(typeof p === 'function' ? p(s.wsReg) : p) } }));
export function wsRegLocate() {
  wsRegSet({ locating: true, locError: false });
  const fallback = () => wsRegSet({ locating: false, loc: { lat: 25.2048, lng: 51.4426, demo: true } });
  if (!navigator.geolocation) return fallback();
  navigator.geolocation.getCurrentPosition(
    (p) => wsRegSet({ locating: false, loc: { lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }, mapsUrl: '' }),
    () => fallback(), { timeout: 6000 },
  );
}
const mapsOk = (u) => /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(u.trim());
export function wsRegErrors(r) {
  const used = get().admin.workshops.map((w) => w.cr);
  const phoneTaken = (p) => p.replace(/\D/g, '').endsWith(CUSTOMER.phone.replace(/\D/g, '').slice(-8));
  return [
    { name: !r.name.trim(), owner: !r.owner.trim(), cr: !/^\d{4,10}$/.test(r.cr.trim()) ? 'format' : used.includes(r.cr.trim()) ? 'taken' : false, crFile: !r.crFile, crExpiry: !r.crExpiry },
    { loc: !r.loc && !mapsOk(r.mapsUrl), mapsUrl: !!r.mapsUrl && !mapsOk(r.mapsUrl), phone: r.phone.replace(/\D/g, '').length < 8, email: !!r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) },
    { specialties: r.specialties.length === 0, makes: r.makes.length === 0 && !r.specialties.includes('general') },
    { loginPhone: r.loginPhone.replace(/\D/g, '').length < 8 ? 'format' : phoneTaken(r.loginPhone) ? 'taken' : false, password: r.password.length < 8, agreement: !r.agreement },
  ][r.step];
}
export function wsRegNext() {
  const r = get().wsReg;
  const errs = wsRegErrors(r);
  if (Object.values(errs).some(Boolean)) return wsRegSet({ tried: true });
  if (r.step < 3) return wsRegSet({ step: r.step + 1, tried: false });
  const manual = get().admin.manualApproval;
  const id = 'W-071';
  const status = manual ? 'pending' : 'active';
  setAdmin((a) => ({ workshops: [{ id, ar: r.name.trim(), en: r.name.trim(), owner: r.owner.trim(), phone: r.phone.trim(), cr: r.cr.trim(), crExpiry: r.crExpiry, status, joined: Date.now(), last: Date.now(), specialties: r.specialties, makes: r.makes, rating: null, isNew: true, newDoc: false, cancels: [], registered: true, loc: r.loc, mapsUrl: r.mapsUrl, lang: r.lang }, ...a.workshops] }));
  logActivity(r.owner.trim(), `تسجيل ورشة جديدة ${id}: ${r.name.trim()} — موافقة على اتفاقية التعاون`, `New workshop registered ${id}: ${r.name.trim()} — accepted the cooperation agreement`);
  wsRegSet({ status, id, tried: false });
}
