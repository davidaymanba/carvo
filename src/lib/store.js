import { useSyncExternalStore } from 'react';
import {
  DEFAULT_TIERS, COMPETITOR_OFFERS, MY_OFFER_META, PICKUP_CODE, OTP_CODE, CUSTOMER,
  PARTS, MAKES, MODELS, commission, fmt2, maskContacts, PROMO_CODES, promoDiscount,
} from './data';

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
    make: null, model: null, year: null,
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
  const make = MAKES.find((m) => m.id === c.make);
  const model = (MODELS[c.make] || MODELS.default).find((m) => m.id === c.model);
  const part = PARTS.find((p) => p.id === c.part);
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
export const pickMake = (make) => setCust((c) => ({ make, model: c.make === make ? c.model : null, year: c.make === make ? c.year : null }));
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
  later(3000, () => { if (get().cust.screen === 'otp') sendRequest(); });
}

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
  if (s.ws.locked || !s.cust.rejectReason) return;
  const reason = REJECT_REASONS.find((r) => r.id === s.cust.rejectReason);
  setRequest({ status: 'refunded' });
  setCust({ rejectOpen: false, screen: 'refund' });
  setWs((w) => ({ deal: w.deal ? { ...w.deal, status: 'cancelled', reason } : null }));
  notify('workshop', {
    tone: 'danger',
    title: { ar: `ألغى العميل الصفقة ${s.request.id}`, en: `Customer cancelled ${s.request.id}`, ur: `گاہک نے منسوخ کیا ${s.request.id}` },
    body: { ar: `السبب: ${reason.ar} — يُرد العربون للعميل`, en: `Reason: ${reason.en} — deposit refunded` },
    go: () => setWs({ tab: 'prep' }),
  });
}
export function resendRequest() { sendRequest(); }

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

export function wsSubmitOffer() {
  const s = get();
  const price = Number(s.ws.form.price);
  if (!price || !s.ws.openReq) return;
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
export function adminConfirmPickup() {
  const s = get();
  if (!s.ws.deal?.pickupReported || s.request?.status !== 'confirmed') return;
  setWs((w) => ({ deal: { ...w.deal, closedByAdmin: true } }));
  complete();
  adminToast(tx2(s, `تم تأكيد الاستلام وإغلاق ${s.request.id}`, `Pickup confirmed, ${s.request.id} closed`));
}
const tx2 = (s, ar, en) => (s.lang === 'ar' ? ar : en);

// ------------------------------------------------------------------
// Workshop: cancel deal (Q-16), no-show cancel (Q-17), customer picked up (3.9, Q-18)
// ------------------------------------------------------------------
export const WS_CANCEL_REASONS = [
  { id: 'sold', ar: 'القطعة بيعت أو لم تعد متوفرة', en: 'Part sold or no longer available', ur: 'پرزہ بک گیا یا دستیاب نہیں' },
  { id: 'defect', ar: 'اكتشفت عيباً في القطعة', en: 'Found a defect in the part', ur: 'پرزے میں خرابی ملی' },
  { id: 'wrong', ar: 'خطأ في السعر أو بيانات العرض', en: 'Wrong price or offer details', ur: 'قیمت یا تفصیل میں غلطی' },
  { id: 'other', ar: 'سبب آخر', en: 'Other reason', ur: 'دوسری وجہ' },
];
export const wsOpenSheet = (sheet) => setWs({ sheet, cancelReason: null });
export const wsCloseSheet = () => setWs({ sheet: null });
export const wsPickCancelReason = (cancelReason) => setWs({ cancelReason });
export const wsSkip48h = () => setWs((w) => ({ skewH: w.skewH + get().timersCfg.showUpHours }));
export const noShowReadyAt = (s) => (s.ws.deal?.confirmedAt || 0) + s.timersCfg.showUpHours * 3600000 - s.ws.skewH * 3600000;

function logCancellation(s, by, reason) {
  set((st) => ({ ...st, cancellations: [{ id: s.request.id, by, reason, at: Date.now() }, ...st.cancellations] }));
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
    body: { ar: `ألغت الورشة الحجز لعدم الحضور خلال ${s.timersCfg.showUpHours} ساعة`, en: `The workshop cancelled because you didn't come within ${s.timersCfg.showUpHours}h` },
    go: () => custGo('cancelled'),
  });
}

export function wsReportPickup() {
  const s = get();
  if (s.ws.deal?.status !== 'confirmed' || s.ws.deal.pickupReported) return;
  setWs((w) => ({ sheet: null, deal: { ...w.deal, pickupReported: true, reportedAt: Date.now() } }));
  notify('customer', {
    title: { ar: `الورشة أبلغت أنك استلمت القطعة ${s.request.id}`, en: `Workshop reports you picked up ${s.request.id}` },
    body: { ar: 'إذا لم تستلمها، قدّم شكوى من صفحة الطلب', en: "If you didn't, file a complaint from the request page" },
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
  notify('customer', {
    tone: 'success',
    title: { ar: `تم تسجيل شكواك ${id}`, en: `Complaint ${id} received` },
    body: { ar: `مرتبطة بالطلب ${s.request.id} — سيتواصل معك فريق CARVO`, en: `Linked to ${s.request.id} — the CARVO team will contact you` },
    silent: true, duration: 3200,
  });
}
