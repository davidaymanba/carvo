// Mock records for the admin screens (spec 7.2). Live demo records are merged in at render time.
const NOW = Date.now();
const D = 86400000;
const H = 3600000;
export const ago = (days, hours = 0) => NOW - days * D - hours * H;

// Specialties (spec 3.0) — each maps to make origins; "general" covers every make.
export const SPECIALTIES = [
  { id: 'jp', ar: 'ياباني', en: 'Japanese', ur: 'جاپانی' },
  { id: 'kr', ar: 'كوري', en: 'Korean', ur: 'کوریائی' },
  { id: 'cn', ar: 'صيني', en: 'Chinese', ur: 'چینی' },
  { id: 'eu', ar: 'أوروبي', en: 'European', ur: 'یورپی' },
  { id: 'us', ar: 'أمريكي', en: 'American', ur: 'امریکی' },
  { id: 'general', ar: 'عام', en: 'General', ur: 'عام' },
];

export const ACCOUNT_STATUS = {
  pending: { ar: 'قيد المراجعة', en: 'Under review', c: 'bg-amber-50 text-amber-700 ring-amber-200' },
  active: { ar: 'نشط', en: 'Active', c: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  suspended: { ar: 'موقوف', en: 'Suspended', c: 'bg-zinc-100 text-zinc-600 ring-zinc-200' },
  banned: { ar: 'محظور', en: 'Banned', c: 'bg-red-50 text-red-700 ring-red-200' },
};

const cx = (at, req, ws, cust, by, reason, afterMin) => ({ at, req, ws, cust, by, reason, afterMin });

export const MOCK_WORKSHOPS = [
  { id: 'W-012', ar: 'ورشة النور لقطع الغيار', en: 'Al Noor Spare Parts', owner: 'سالم المري', phone: '+974 4460 2481', cr: '000000', crExpiry: '2027-08-31', status: 'active', joined: ago(140), last: ago(0, 1), specialties: ['jp', 'kr'], rating: 4.8, isNew: false, newDoc: false, live: true,
    cancels: [cx(ago(21), 'P-088', 'W-012', 'خالد', 'workshop', { ar: 'بيعت القطعة', en: 'Part sold' }, 95)] },
  { id: 'W-018', ar: 'تشليح الخليج', en: 'Gulf Scrapyard', owner: 'محمد الكواري', phone: '+974 4450 1190', cr: '118204', crExpiry: '2027-02-10', status: 'active', joined: ago(120), last: ago(0, 3), specialties: ['jp', 'us'], rating: 4.6, isNew: false, newDoc: false, cancels: [] },
  { id: 'W-023', ar: 'تشليح الوكرة الحديث', en: 'Al Wakra Modern', owner: 'راشد النعيمي', phone: '+974 4464 8820', cr: '120577', crExpiry: '2027-05-01', status: 'active', joined: ago(98), last: ago(1), specialties: ['general'], rating: 4.9, isNew: false, newDoc: false,
    cancels: [cx(ago(12), 'P-101', 'W-023', 'فهد', 'customer', { ar: 'غيّرت رأيي', en: 'Changed my mind' }, 30), cx(ago(70), 'P-041', 'W-023', 'سعيد', 'customer', { ar: 'إلغاء قبل الذهاب', en: 'Cancel before going' }, 4)] },
  { id: 'W-031', ar: 'ورشة السيلية', en: 'Al Sailiya Workshop', owner: 'عبدالله الهاجري', phone: '+974 4411 3375', cr: '123941', crExpiry: '2027-01-15', status: 'active', joined: ago(75), last: ago(0, 6), specialties: ['kr', 'cn'], rating: 4.3, isNew: false, newDoc: false, cancels: [] },
  { id: 'W-058', ar: 'تشليح مسيعيد', en: 'Mesaieed Scrapyard', owner: 'ناصر العطية', phone: '+974 4476 0912', cr: '131006', crExpiry: '2026-12-20', status: 'active', joined: ago(40), last: ago(2), specialties: ['eu', 'us'], rating: 4.5, isNew: false, newDoc: true, cancels: [] },
  { id: 'W-064', ar: 'ورشة الريان للسكراب', en: 'Al Rayyan Scrap', owner: 'حمد السليطي', phone: '+974 4402 7781', cr: '134820', crExpiry: '2028-03-09', status: 'pending', joined: ago(0, 20), last: ago(0, 20), specialties: ['jp'], rating: null, isNew: true, newDoc: false, cancels: [] },
  { id: 'W-041', ar: 'تشليح الصناعية ٣٢', en: 'Industrial 32 Scrap', owner: 'جاسم المهندي', phone: '+974 4458 2210', cr: '127333', crExpiry: '2027-04-22', status: 'suspended', statusReason: 'تكرار طلب أكثر من الباقي', joined: ago(88), last: ago(9), specialties: ['general'], rating: 3.4, isNew: false, newDoc: false,
    cancels: [cx(ago(15), 'P-093', 'W-041', 'علي', 'customer', { ar: 'طلبت الورشة أكثر من الباقي', en: 'Asked for more than the balance' }, 120), cx(ago(30), 'P-077', 'W-041', 'مريم', 'workshop', { ar: 'أخرى', en: 'Other' }, 600)] },
];

export const MOCK_CUSTOMERS = [
  { id: 'U-2041', name: 'خالد الدوسري', phone: '+974 5501 8872', email: 'khalid@example.com', lang: 'ar', status: 'active', joined: ago(60), last: ago(1), deals: 3,
    cancels: [cx(ago(21), 'P-088', 'ورشة النور لقطع الغيار', 'خالد', 'workshop', { ar: 'ألغت الورشة: بيعت القطعة', en: 'Workshop cancelled: part sold' }, 95)] },
  { id: 'U-2077', name: 'فهد العبدالله', phone: '+974 6611 2045', email: '', lang: 'ar', status: 'active', joined: ago(45), last: ago(12), deals: 1,
    cancels: [cx(ago(12), 'P-101', 'تشليح الوكرة الحديث', 'فهد', 'customer', { ar: 'غيّرت رأيي', en: 'Changed my mind' }, 30)] },
  { id: 'U-2103', name: 'Rajesh Kumar', phone: '+974 3340 7719', email: 'rajesh@example.com', lang: 'en', status: 'active', joined: ago(33), last: ago(3), deals: 2, cancels: [] },
  { id: 'U-2150', name: 'سعيد المري', phone: '+974 7712 9031', email: '', lang: 'ar', status: 'suspended', statusReason: 'إلغاءات متكررة بعد كشف الموقع', joined: ago(80), last: ago(25), deals: 0,
    cancels: [cx(ago(70), 'P-041', 'تشليح الوكرة الحديث', 'سعيد', 'customer', { ar: 'إلغاء قبل الذهاب', en: 'Cancel before going' }, 4), cx(ago(40), 'P-063', 'تشليح الخليج', 'سعيد', 'customer', { ar: 'إلغاء قبل الذهاب', en: 'Cancel before going' }, 6)] },
  { id: 'U-2188', name: 'مريم الكبيسي', phone: '+974 5588 1203', email: 'mariam@example.com', lang: 'ar', status: 'active', joined: ago(18), last: ago(0, 5), deals: 1, cancels: [] },
];

// Requests history for the requests screen (live request is prepended at render)
export const MOCK_REQUESTS = [
  { id: 'P-124', car: { ar: 'نيسان صني 2015', en: 'Nissan Sunny 2015' }, part: { ar: 'الرديتر', en: 'Radiator' }, cust: 'مريم الكبيسي', phone: '+974 5588 1203', ws: null, offers: 0, st: 'pending', at: ago(0, 0.5), amount: null, stale: true },
  { id: 'P-121', car: { ar: 'نيسان باترول 2016', en: 'Nissan Patrol 2016' }, part: { ar: 'الصدام الأمامي', en: 'Front bumper' }, cust: 'Rajesh Kumar', phone: '+974 3340 7719', ws: null, offers: 3, st: 'offers', at: ago(0, 0.2), amount: null },
  { id: 'P-118', car: { ar: 'هيونداي توسان 2020', en: 'Hyundai Tucson 2020' }, part: { ar: 'مرآة جانبية', en: 'Side mirror' }, cust: 'خالد الدوسري', phone: '+974 5501 8872', ws: 'W-031', offers: 4, st: 'confirmed', at: ago(0, 1), amount: 340 },
  { id: 'P-112', car: { ar: 'شفروليه تاهو 2017', en: 'Chevrolet Tahoe 2017' }, part: { ar: 'الدينمو', en: 'Alternator' }, cust: 'Rajesh Kumar', phone: '+974 3340 7719', ws: 'W-018', offers: 5, st: 'completed', at: ago(0, 3), amount: 420 },
  { id: 'P-109', car: { ar: 'كيا سبورتاج 2019', en: 'Kia Sportage 2019' }, part: { ar: 'مصباح خلفي', en: 'Tail light' }, cust: 'مريم الكبيسي', phone: '+974 5588 1203', ws: 'W-031', offers: 2, st: 'refunded', reason: 'mismatch', at: ago(0, 5), amount: 210 },
  { id: 'P-101', car: { ar: 'تويوتا لاندكروزر 2014', en: 'Toyota Land Cruiser 2014' }, part: { ar: 'ناقل الحركة', en: 'Gearbox' }, cust: 'فهد العبدالله', phone: '+974 6611 2045', ws: 'W-023', offers: 3, st: 'refunded', reason: 'mind', at: ago(12), amount: 3500 },
  { id: 'P-093', car: { ar: 'جي إم سي يوكن 2013', en: 'GMC Yukon 2013' }, part: { ar: 'الصدام الخلفي', en: 'Rear bumper' }, cust: 'علي الشمري', phone: '+974 5530 4400', ws: 'W-041', offers: 2, st: 'refunded', reason: 'overprice', at: ago(15), amount: 650 },
  { id: 'P-088', car: { ar: 'تويوتا كامري 2016', en: 'Toyota Camry 2016' }, part: { ar: 'غطاء المحرك', en: 'Hood' }, cust: 'خالد الدوسري', phone: '+974 5501 8872', ws: 'W-012', offers: 4, st: 'cancelled', reason: 'ws', at: ago(21), amount: 900 },
  { id: 'P-063', car: { ar: 'فورد إكسبلورر 2018', en: 'Ford Explorer 2018' }, part: { ar: 'مصباح أمامي', en: 'Headlight' }, cust: 'سعيد المري', phone: '+974 7712 9031', ws: 'W-018', offers: 3, st: 'refunded', reason: 'beforego', at: ago(40), amount: 380 },
  { id: 'P-052', car: { ar: 'لكزس ES 2016', en: 'Lexus ES 2016' }, part: { ar: 'مرآة جانبية', en: 'Side mirror' }, cust: 'مريم الكبيسي', phone: '+974 5588 1203', ws: 'W-012', offers: 2, st: 'completed', at: ago(52), amount: 260 },
  { id: 'P-041', car: { ar: 'هيونداي سوناتا 2019', en: 'Hyundai Sonata 2019' }, part: { ar: 'كمبروسر المكيف', en: 'A/C compressor' }, cust: 'سعيد المري', phone: '+974 7712 9031', ws: 'W-023', offers: 2, st: 'refunded', reason: 'beforego', at: ago(70), amount: 700 },
  { id: 'P-030', car: { ar: 'نيسان باترول 2012', en: 'Nissan Patrol 2012' }, part: { ar: 'السلف', en: 'Starter motor' }, cust: 'فهد العبدالله', phone: '+974 6611 2045', ws: null, offers: 0, st: 'closed', at: ago(85), amount: null },
];

// Cancellation reasons used by the requests filter (spec 7.2)
export const CANCEL_REASONS = {
  beforego: { ar: 'إلغاء قبل الذهاب', en: 'Cancel before going' },
  mind: { ar: 'غيّرت رأيي', en: 'Changed my mind' },
  mismatch: { ar: 'غير مطابقة', en: 'Not as described' },
  overprice: { ar: 'طلبت الورشة أكثر من الباقي', en: 'Workshop asked for more' },
  ws: { ar: 'ألغت الورشة', en: 'Workshop cancelled' },
  noshow: { ar: 'لم يحضر', en: 'No-show' },
  auto: { ar: 'إلغاء تلقائي', en: 'Auto-cancel' },
};

export const OFFER_STATUS = {
  active: { ar: 'نشط', en: 'Active' },
  expired: { ar: 'منتهي', en: 'Expired' },
  withdrawn: { ar: 'مسحوب', en: 'Withdrawn' },
  paid: { ar: 'مدفوع', en: 'Paid' },
  closed: { ar: 'مغلق', en: 'Closed' },
  cancelled: { ar: 'ملغى', en: 'Cancelled' },
};

export const MOCK_OFFERS = [
  { id: 'O-1241', req: 'P-121', ws: 'W-018', price: 1150, st: 'active', at: ago(0, 0.2) },
  { id: 'O-1240', req: 'P-121', ws: 'W-023', price: 1320, st: 'active', at: ago(0, 0.3) },
  { id: 'O-1236', req: 'P-118', ws: 'W-031', price: 340, st: 'paid', at: ago(0, 1.2) },
  { id: 'O-1235', req: 'P-118', ws: 'W-012', price: 390, st: 'closed', at: ago(0, 1.3) },
  { id: 'O-1230', req: 'P-112', ws: 'W-012', price: 480, st: 'closed', at: ago(0, 3.5) },
  { id: 'O-1219', req: 'P-112', ws: 'W-018', price: 420, st: 'paid', at: ago(0, 4) },
  { id: 'O-1205', req: 'P-109', ws: 'W-031', price: 210, st: 'cancelled', at: ago(0, 6) },
  { id: 'O-1188', req: 'P-101', ws: 'W-058', price: 3900, st: 'withdrawn', withdrawReason: 'بيعت القطعة في المحل', at: ago(12) },
  { id: 'O-1170', req: 'P-093', ws: 'W-041', price: 650, st: 'cancelled', at: ago(15) },
  { id: 'O-1150', req: 'P-063', ws: 'W-023', price: 410, st: 'expired', at: ago(41) },
];

export const COMPLAINT_STATUS = {
  new: { ar: 'جديدة', en: 'New', c: 'bg-maroon-50 text-maroon ring-maroon/20' },
  open: { ar: 'قيد المتابعة', en: 'In progress', c: 'bg-amber-50 text-amber-700 ring-amber-200' },
  closed: { ar: 'مغلقة', en: 'Closed', c: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

export const MOCK_COMPLAINTS = [
  { id: 'C-198', reqId: 'P-093', from: 'علي الشمري', reason: { ar: 'طلبت الورشة أكثر من الباقي', en: 'Workshop asked for more than the balance' }, text: 'طلبوا ١٠٠ ريال زيادة عن المكتوب', st: 'closed', reply: 'تم التواصل مع الورشة وإيقافها مؤقتاً', replyBy: 'أحمد', at: ago(15) },
  { id: 'C-195', reqId: 'P-052', from: 'مريم الكبيسي', reason: { ar: 'مشكلة في القطعة', en: 'Problem with the part' }, text: 'المرآة توقفت عن العمل بعد أسبوع والورشة لا ترد', st: 'open', reply: '', at: ago(20) },
];

// Admin accounts (spec 2.2) with the three notification boxes
export const NOTIF_GROUPS = [
  { id: 'finance', ar: 'الإشعارات المالية', en: 'Financial notifications' },
  { id: 'ops', ar: 'إشعارات التشغيل', en: 'Operations notifications' },
  { id: 'late', ar: 'تنبيهات القرارات المتأخرة', en: 'Overdue-decision alerts' },
];
export const MOCK_ACCOUNTS = [
  { id: 'A-1', name: 'علي', role: { ar: 'المدير العام', en: 'General manager' }, phone: '+974 5500 0001', email: 'ali@carvo.qa', gm: true, status: 'active', boxes: { finance: true, ops: true, late: true }, joined: ago(150) },
  { id: 'A-2', name: 'أحمد', role: { ar: 'شريك · التشغيل', en: 'Partner · Operations' }, phone: '+974 5500 0002', email: 'ahmed@carvo.qa', status: 'active', boxes: { finance: false, ops: true, late: true }, joined: ago(140) },
  { id: 'A-3', name: 'يوسف', role: { ar: 'شريك · المحاسب', en: 'Partner · Accountant' }, phone: '+974 5500 0003', email: 'yousef@carvo.qa', status: 'active', boxes: { finance: true, ops: false, late: false }, joined: ago(130) },
];

// Seed activity log (spec 9.2): time, user, action, old → new
export const SEED_ACTIVITY = [
  { at: ago(0, 2), by: 'أحمد', ar: 'إعادة تنبيه الورش المطابقة للطلب P-117', en: 'Re-alerted matching workshops for P-117' },
  { at: ago(0, 5), by: 'النظام', ar: 'استرداد عربون P-109 — غير مطابقة للصور', en: 'Deposit refunded for P-109 — not as pictured' },
  { at: ago(1), by: 'علي', ar: 'تعديل الإعداد «صلاحية العرض»', en: 'Changed setting “Offer validity”', from: '48', to: '24' },
  { at: ago(9), by: 'أحمد', ar: 'إيقاف الورشة W-041 — تكرار طلب أكثر من الباقي', en: 'Suspended workshop W-041 — repeatedly asked for more than the balance', from: 'نشط', to: 'موقوف' },
  { at: ago(25), by: 'علي', ar: 'إيقاف العميل U-2150 — إلغاءات متكررة بعد كشف الموقع', en: 'Suspended customer U-2150 — repeated cancellations after reveal', from: 'نشط', to: 'موقوف' },
  { at: ago(60), by: 'علي', ar: 'إنشاء حساب إدارة: يوسف', en: 'Created admin account: Yousef' },
];
