// ---------- Mock catalog & business rules ----------

export const MAKES = [
  { id: 'toyota', ar: 'تويوتا', en: 'Toyota', mono: 'TY', origin: 'jp', color: '#8A1538' },
  { id: 'nissan', ar: 'نيسان', en: 'Nissan', mono: 'NS', origin: 'jp', color: '#374151' },
  { id: 'lexus', ar: 'لكزس', en: 'Lexus', mono: 'LX', origin: 'jp', color: '#1F2937' },
  { id: 'hyundai', ar: 'هيونداي', en: 'Hyundai', mono: 'HY', origin: 'kr', color: '#1E3A5F' },
  { id: 'kia', ar: 'كيا', en: 'Kia', mono: 'KI', origin: 'kr', color: '#991B1B' },
  { id: 'gmc', ar: 'جي إم سي', en: 'GMC', mono: 'GM', origin: 'us', color: '#7F1D1D' },
  { id: 'chevrolet', ar: 'شفروليه', en: 'Chevrolet', mono: 'CH', origin: 'us', color: '#B45309' },
  { id: 'ford', ar: 'فورد', en: 'Ford', mono: 'FD', origin: 'us', color: '#1E40AF' },
  { id: 'mercedes', ar: 'مرسيدس', en: 'Mercedes', mono: 'MB', origin: 'eu', color: '#475569' },
  { id: 'bmw', ar: 'بي إم دبليو', en: 'BMW', mono: 'BW', origin: 'eu', color: '#0369A1' },
  { id: 'mitsubishi', ar: 'ميتسوبيشي', en: 'Mitsubishi', mono: 'MT', origin: 'jp', color: '#B91C1C' },
  { id: 'geely', ar: 'جيلي', en: 'Geely', mono: 'GL', origin: 'cn', color: '#0F766E' },
];

export const MODELS = {
  toyota: [
    { id: 'camry', ar: 'كامري', en: 'Camry' },
    { id: 'landcruiser', ar: 'لاندكروزر', en: 'Land Cruiser' },
    { id: 'prado', ar: 'برادو', en: 'Prado' },
    { id: 'corolla', ar: 'كورولا', en: 'Corolla' },
    { id: 'hilux', ar: 'هايلكس', en: 'Hilux' },
    { id: 'yaris', ar: 'يارس', en: 'Yaris' },
  ],
  default: [
    { id: 'm1', ar: 'سيدان', en: 'Sedan' },
    { id: 'm2', ar: 'دفع رباعي', en: 'SUV' },
    { id: 'm3', ar: 'بيك أب', en: 'Pickup' },
    { id: 'm4', ar: 'كوبيه', en: 'Coupe' },
  ],
};

export const YEARS = Array.from({ length: 14 }, (_, i) => 2025 - i);

export const PART_GROUPS = {
  lights: { ar: 'الإضاءة', en: 'Lighting' },
  body: { ar: 'الهيكل', en: 'Body' },
  engine: { ar: 'المحرك والتبريد', en: 'Engine & cooling' },
  electrical: { ar: 'الكهرباء', en: 'Electrical' },
};

export const PARTS = [
  { id: 'headlight', ar: 'مصباح أمامي', en: 'Headlight', group: 'lights', art: 'headlight', syn: ['شمعه', 'شمعة', 'ليت', 'لايت', 'كشاف', 'فنر', 'ضوء', 'سراج', 'headlight', 'lamp'] },
  { id: 'taillight', ar: 'مصباح خلفي', en: 'Tail light', group: 'lights', art: 'headlight', syn: ['اسطب', 'ستوب', 'سطب', 'stop', 'tail'] },
  { id: 'front_bumper', ar: 'الصدام الأمامي', en: 'Front bumper', group: 'body', art: 'bumper', syn: ['بمبر', 'بامبر', 'دعاميه', 'دعامية', 'صدام', 'bumper'] },
  { id: 'rear_bumper', ar: 'الصدام الخلفي', en: 'Rear bumper', group: 'body', art: 'bumper', syn: ['بمبر خلفي', 'دعاميه خلفيه', 'rear bumper'] },
  { id: 'mirror', ar: 'مرآة جانبية', en: 'Side mirror', group: 'body', art: 'mirror', syn: ['مرايه', 'مراية', 'مرايا', 'mirror'] },
  { id: 'hood', ar: 'غطاء المحرك', en: 'Hood', group: 'body', art: 'bumper', syn: ['كبوت', 'كبود', 'بونيت', 'hood', 'bonnet'] },
  { id: 'radiator', ar: 'الرديتر', en: 'Radiator', group: 'engine', art: 'gear', syn: ['رديتر', 'ردياتير', 'مبرد', 'radiator'] },
  { id: 'gearbox', ar: 'ناقل الحركة', en: 'Gearbox', group: 'engine', art: 'gear', syn: ['قير', 'جير', 'gear', 'transmission'] },
  { id: 'engine', ar: 'المحرك', en: 'Engine', group: 'engine', art: 'gear', syn: ['مكينه', 'مكينة', 'ماكينة', 'engine'] },
  { id: 'alternator', ar: 'الدينمو', en: 'Alternator', group: 'electrical', art: 'gear', syn: ['دينامو', 'دينمو', 'alternator'] },
  { id: 'starter', ar: 'السلف', en: 'Starter motor', group: 'electrical', art: 'gear', syn: ['سلف', 'مارش', 'starter'] },
  { id: 'ac_compressor', ar: 'كمبروسر المكيف', en: 'A/C compressor', group: 'electrical', art: 'gear', syn: ['كمبروسر', 'كمبريسور', 'compressor', 'مكيف'] },
];

const IDK = { id: 'idk', ar: 'لا أعرف', en: "I don't know" };
export const QUESTIONS = {
  lights: [
    { id: 'side', ar: 'أي جهة؟', en: 'Which side?', opts: [{ id: 'right', ar: 'يمين', en: 'Right' }, { id: 'left', ar: 'يسار', en: 'Left' }, IDK] },
    { id: 'tech', ar: 'نوع الإضاءة', en: 'Lamp type', opts: [{ id: 'halogen', ar: 'هالوجين', en: 'Halogen' }, { id: 'xenon', ar: 'زينون', en: 'Xenon' }, { id: 'led', ar: 'LED', en: 'LED' }, IDK] },
  ],
  body: [
    { id: 'side', ar: 'أي جهة؟', en: 'Which side?', opts: [{ id: 'right', ar: 'يمين', en: 'Right' }, { id: 'left', ar: 'يسار', en: 'Left' }, IDK] },
    { id: 'color', ar: 'لون السيارة', en: 'Car colour', opts: [{ id: 'white', ar: 'أبيض', en: 'White' }, { id: 'black', ar: 'أسود', en: 'Black' }, { id: 'silver', ar: 'فضي', en: 'Silver' }, IDK] },
    { id: 'sensors', ar: 'مع حساسات؟', en: 'With sensors?', opts: [{ id: 'yes', ar: 'نعم', en: 'Yes' }, { id: 'no', ar: 'لا', en: 'No' }, IDK] },
  ],
  engine: [
    { id: 'cc', ar: 'سعة المحرك', en: 'Engine size', opts: [{ id: '2.5', ar: '2.5L', en: '2.5L' }, { id: '3.5', ar: '3.5L', en: '3.5L' }, IDK] },
    { id: 'trans', ar: 'نوع القير', en: 'Transmission', opts: [{ id: 'auto', ar: 'أوتوماتيك', en: 'Automatic' }, { id: 'manual', ar: 'عادي', en: 'Manual' }, IDK] },
  ],
  electrical: [
    { id: 'cc', ar: 'سعة المحرك', en: 'Engine size', opts: [{ id: '2.5', ar: '2.5L', en: '2.5L' }, { id: '3.5', ar: '3.5L', en: '3.5L' }, IDK] },
  ],
};

export function normalizeAr(s = '') {
  return s
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

// returns [{part, via}] where via is the matched synonym if the match came from Gulf slang
export function searchParts(q) {
  const n = normalizeAr(q);
  if (!n) return [];
  const out = [];
  for (const p of PARTS) {
    if (normalizeAr(p.ar).includes(n) || p.en.toLowerCase().includes(n)) { out.push({ part: p, via: null }); continue; }
    const syn = p.syn.find((s) => normalizeAr(s).startsWith(n) || n.startsWith(normalizeAr(s)));
    if (syn) out.push({ part: p, via: q.trim() });
  }
  return out;
}

export const PART_TYPES = {
  oem_used: { ar: 'أصلي وكالة مستعمل', en: 'Genuine OEM · used', ur: 'اصلی استعمال شدہ' },
  aftermarket_used: { ar: 'تجاري مستعمل', en: 'Aftermarket · used', ur: 'تجارتی استعمال شدہ' },
  refurb: { ar: 'مجدد', en: 'Refurbished', ur: 'مرمت شدہ' },
};
export const CONDITIONS = {
  excellent: { ar: 'ممتازة', en: 'Excellent', ur: 'بہترین' },
  good: { ar: 'جيدة', en: 'Good', ur: 'اچھی' },
  fair: { ar: 'مقبولة', en: 'Fair', ur: 'قابل قبول' },
};

export const WORKSHOPS = {
  noor: {
    ar: 'ورشة النور لقطع الغيار', en: 'Al Noor Spare Parts',
    addr: { ar: 'المنطقة الصناعية، شارع 24', en: 'Industrial Area, Street 24' },
    hours: { ar: 'السبت – الخميس · 7:00 ص – 9:00 م', en: 'Sat – Thu · 7:00 AM – 9:00 PM' },
    phone: '+974 4460 2481', cr: '000000', // placeholder CR for the demo
    mapsUrl: 'https://maps.google.com/?q=25.2048,51.4426',
  },
  gulf: { ar: 'تشليح الخليج', en: 'Gulf Scrapyard', addr: { ar: 'المنطقة الصناعية، شارع 41', en: 'Industrial Area, St 41' } },
  wakra: { ar: 'تشليح الوكرة الحديث', en: 'Al Wakra Modern', addr: { ar: 'الوكرة، المنطقة الحرفية', en: 'Al Wakra Crafts Area' } },
  sailiya: { ar: 'ورشة السيلية', en: 'Al Sailiya Workshop', addr: { ar: 'السيلية، شارع 7', en: 'Al Sailiya, St 7' } },
};

// competitor offers arrive on a schedule after a request is published
export const COMPETITOR_OFFERS = [
  { id: 'O-1262', price: 280, rating: 4.6, reviews: 128, type: 'oem_used', condition: 'good', warranty: 7, ws: 'gulf', delay: 3200, note: { ar: 'القطعة مفحوصة، خدش بسيط في الإطار', en: 'Tested, minor scratch on the housing' } },
  { id: 'O-1263', price: 320, rating: 4.9, reviews: 211, type: 'oem_used', condition: 'excellent', warranty: 14, ws: 'wakra', delay: 4600, note: { ar: 'من سيارة حادث خلفي، الزجاج سليم 100%', en: 'From a rear-ended car, lens 100% intact' } },
  { id: 'O-1268', price: 300, rating: 4.3, reviews: 64, type: 'refurb', condition: 'excellent', warranty: 30, ws: 'sailiya', delay: 8600, note: { ar: 'مجدد بالكامل مع ضمان شهر', en: 'Fully refurbished with 1-month warranty' } },
];
export const MY_OFFER_META = { id: 'O-1265', rating: 4.8, reviews: 173, ws: 'noor' };

// Demo placeholders — replace with CARVO's real commercial registration.
export const CARVO_INFO = { cr: '000000', ar: 'منصة CARVO', en: 'CARVO platform' };

// Demo discount codes — applied to the deposit (CARVO commission) only;
// the cash balance the workshop collects never changes.
export const PROMO_CODES = {
  CARVO10: { type: 'pct', value: 10, ar: 'خصم 10% على العربون', en: '10% off the deposit' },
  WELCOME10: { type: 'fixed', value: 10, ar: 'خصم 10 ريال على العربون', en: 'QAR 10 off the deposit' },
};
export const MIN_DEPOSIT = 1; // a discount never takes the deposit below this
export function promoDiscount(code, deposit) {
  const p = PROMO_CODES[code];
  if (!p || deposit <= 0) return 0;
  const raw = p.type === 'pct' ? (deposit * p.value) / 100 : p.value;
  return Math.round(Math.min(raw, Math.max(0, deposit - MIN_DEPOSIT)) * 100) / 100;
}

export const PICKUP_CODE = '4827';
export const OTP_CODE = '7391';
export const CUSTOMER = { ar: 'محمد', en: 'Mohammed', phone: '+974 5512 3456' };

export const DEFAULT_TIERS = [
  { upTo: 500, rate: 15, min: 0 },
  { upTo: 2000, rate: 12, min: 75 },
  { upTo: null, rate: 8, min: 240 },
];

export function tierIndex(price, tiers = DEFAULT_TIERS) {
  if (!price || price <= 0) return -1;
  for (let i = 0; i < tiers.length; i++) if (tiers[i].upTo == null || price <= tiers[i].upTo) return i;
  return tiers.length - 1;
}

export function commission(price, tiers = DEFAULT_TIERS) {
  const i = tierIndex(price, tiers);
  if (i < 0) return 0;
  const t = tiers[i];
  const c = Math.max((price * t.rate) / 100, t.min || 0);
  return Math.round(c * 100) / 100;
}

// Live contact masking for notes fields
const DIGITS = '0-9٠-٩۰-۹';
const PHONE_RE = new RegExp(`(\\+?[${DIGITS}][${DIGITS}\\s-]{5,}[${DIGITS}])`, 'g');
const WORDS_RE = /(واتساب|واتس اب|واتس|وتساب|whats\s?app|wa\.me|رقمي|رقم جوالي|اتصل بي|كلمني|call me|@[\w.]+|instagram|انستا|سناب|snap)/gi;
export function maskContacts(text) {
  let flagged = false;
  const out = text
    .replace(PHONE_RE, (m) => { flagged = true; return '•'.repeat(Math.min(m.length, 10)); })
    .replace(WORDS_RE, (m) => { flagged = true; return '✱'.repeat(Math.min(m.length, 8)); });
  return { text: out, flagged };
}

export const fmt = (n) => {
  const v = Math.round(n * 100) / 100;
  return Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
export const fmt2 = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const tx = (obj, lang) => (obj == null ? '' : typeof obj === 'string' ? obj : obj[lang] ?? obj.en ?? obj.ar);
