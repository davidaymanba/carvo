import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Inbox, Tag, PackageCheck, History, Settings, Bell, BellOff, X, ChevronLeft, ChevronRight, Camera, AlertTriangle,
  Send, Check, Lock, Delete, Clock, Star, Wallet, Globe, Power, Percent, LogOut, Car, Image as ImageIcon,
  CheckCircle2, XCircle, Info, Banknote, User, Ban, UserX, Hash, Languages, MapPin, LocateFixed, Upload, Search, FileText, Store,
} from 'lucide-react';
import {
  useStore, setWs, wsSetTab, wsOpenRequest, wsCloseRequest, wsForm, wsSetNotes, wsSubmitOffer, wsSetLang,
  wsPinPress, wsPinDel, wsUnlock, wsCloseSuccess, wsOpenSheet, wsCloseSheet, wsPickCancelReason, wsCancelDeal,
  wsCancelNoShow, wsReportPickup, wsSkip48h, noShowReadyAt, WS_CANCEL_REASONS, partNoLooksLikePhone,
  openWsReg, closeWsReg, wsRegSet, wsRegNext, wsRegLocate, wsRegErrors,
} from '../lib/store';
import { SPECIALTIES } from '../admin/adminData';
import { MAKES, PART_TYPES, CONDITIONS, commission, tierIndex, fmt, fmt2, tx, CUSTOMER, QUESTIONS, PARTS } from '../lib/data';
import { StatusBar, PhoneToast, PartArt, Toggle, Stars, useNow, hms, LogoMark } from '../ui/kit';

const useW = () => {
  const s = useStore();
  const lang = s.ws.lang;
  return { lang, s, w: (ar, en, ur) => (lang === 'ar' ? ar : lang === 'ur' ? ur ?? en : en), L: (o) => tx(o, lang === 'ur' ? 'en' : lang), rtl: lang !== 'en' };
};
const Cur = ({ v }) => {
  const { w } = useW();
  return <span className="whitespace-nowrap"><span className="font-[Inter] font-bold tabular-nums">{v}</span> {w('ريال', 'QAR', 'ریال')}</span>;
};

const MOCK_REQS = [
  { id: 'P-121', car: { ar: 'نيسان باترول 2016', en: 'Nissan Patrol 2016' }, part: { ar: 'الصدام الأمامي', en: 'Front bumper' }, art: 'bumper', ago: 12, det: { ar: 'أبيض · مع حساسات', en: 'White · with sensors' } },
  { id: 'P-122', car: { ar: 'هيونداي سوناتا 2019', en: 'Hyundai Sonata 2019' }, part: { ar: 'كمبروسر المكيف', en: 'A/C compressor' }, art: 'gear', ago: 26, det: { ar: 'محرك 2.5L', en: '2.5L engine' } },
  { id: 'P-119', car: { ar: 'لكزس LX570 2015', en: 'Lexus LX570 2015' }, part: { ar: 'مرآة جانبية', en: 'Side mirror' }, art: 'mirror', ago: 48, det: { ar: 'يسار · أسود', en: 'Left · Black' } },
];

export default function WorkshopApp() {
  const { s, w, rtl, lang } = useW();
  const ws = s.ws;
  const tabs = [
    { id: 'new', icon: Inbox, label: w('طلبات جديدة', 'New', 'نئی درخواستیں'), badge: s.request && !ws.seen ? 1 : 0 },
    { id: 'offers', icon: Tag, label: w('عروضي', 'My offers', 'میری پیشکشیں') },
    { id: 'prep', icon: PackageCheck, label: w('طلبات التجهيز', 'Prep', 'تیاری'), badge: ws.deal?.status === 'confirmed' ? 1 : 0 },
    { id: 'history', icon: History, label: w('سجل الصفقات', 'History', 'سودوں کی تاریخ'), badge: ws.newRating ? 1 : 0 },
    { id: 'settings', icon: Settings, label: w('الإعدادات', 'Settings', 'ترتیبات') },
  ];
  const Tab = { new: NewTab, offers: OffersTab, prep: PrepTab, history: HistoryTab, settings: SettingsTab }[ws.tab];
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="absolute inset-0 flex flex-col bg-[#F3F2F0] text-ink text-[14px]">
      <StatusBar light />
      <PhoneToast who="workshop" lang={lang} />
      {/* header */}
      <div className="bg-ink text-white pt-[54px] pb-3.5 px-4 relative overflow-hidden shrink-0">
        <div className="absolute -top-20 -end-10 w-56 h-56 rounded-full bg-maroon/40 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-maroon grid place-items-center font-bold text-[18px]">ن</div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-[15px] truncate">{w('ورشة النور لقطع الغيار', 'Al Noor Spare Parts', 'النور اسپیئر پارٹس')}</div>
            <div className="flex items-center gap-1.5 text-[11.5px] mt-0.5">
              {ws.paused
                ? <span className="flex items-center gap-1 text-white/50"><span className="w-1.5 h-1.5 rounded-full bg-white/40" />{w('مغلقة مؤقتاً', 'Temporarily closed', 'عارضی طور پر بند')}</span>
                : <span className="flex items-center gap-1 text-[#5EE0A8]"><span className="w-1.5 h-1.5 rounded-full bg-[#5EE0A8] animate-pulse" />{w('متصل · يستقبل الطلبات', 'Online · receiving requests', 'آن لائن · درخواستیں وصول')}</span>}
            </div>
          </div>
          <div className="flex items-center gap-1 text-[11px] bg-white/10 rounded-full px-2 py-1"><Star size={11} className="text-warn" fill="currentColor" /><span className="font-[Inter] font-bold">4.8</span></div>
        </div>
      </div>
      <AnimatePresence>
        {ws.banner && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0, opacity: 0 }} className="shrink-0 overflow-hidden">
            <div className="bg-[#FCE9B8] text-[#6B4A05] px-3 py-2.5 flex items-center gap-2 text-[12px] font-semibold border-b border-[#EED38A]">
              <BellOff size={15} className="shrink-0" />
              <span className="flex-1 leading-snug">{w('الإشعارات مقفلة — فعّلها لتصلك الطلبات', 'Notifications are off — enable them to get requests', 'اطلاعات بند ہیں — درخواستیں پانے کے لیے فعال کریں')}</span>
              <button onClick={() => setWs({ banner: false, notifOn: true })} className="bg-[#6B4A05] text-white rounded-lg px-2.5 py-1 text-[11px]">{w('تفعيل', 'Enable', 'فعال کریں')}</button>
              <button onClick={() => setWs({ banner: false })}><X size={15} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* content */}
      <div className="relative flex-1 min-h-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={ws.tab + (ws.openReq || '')} className="absolute inset-0 overflow-y-auto no-scrollbar pb-24"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Tab />
          </motion.div>
        </AnimatePresence>
      </div>
      {/* tab bar */}
      <div className="absolute bottom-0 inset-x-0 z-30 h-[84px] pb-5 bg-white/95 backdrop-blur-xl border-t border-black/5 flex">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => wsSetTab(t.id)} className={`flex-1 flex flex-col items-center justify-center gap-1 text-[10px] font-bold relative px-0.5 ${ws.tab === t.id ? 'text-maroon' : 'text-black/40'}`}>
            <div className="relative">
              <t.icon size={21} strokeWidth={ws.tab === t.id ? 2.4 : 2} />
              {t.badge > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1 -end-1.5 w-4 h-4 rounded-full bg-maroon text-white text-[9px] grid place-items-center ring-2 ring-white font-[Inter]">{t.badge}</motion.span>}
            </div>
            <span className="leading-tight text-center line-clamp-1">{t.label}</span>
            {ws.tab === t.id && <motion.span layoutId="wsTab" className="absolute top-0 w-8 h-[3px] rounded-full bg-maroon" />}
          </button>
        ))}
      </div>
      <SuccessOverlay />
      <WsSheet />
      <WsRegister />
    </div>
  );
}

const Title = ({ children, right }) => <div className="px-4 pt-4 pb-2 flex items-center justify-between"><div className="text-[16px] font-bold">{children}</div>{right}</div>;

// ------------------------------------------------------------------
function NewTab() {
  const { s, w, L } = useW();
  if (s.ws.openReq) return <RequestDetail />;
  const r = s.request;
  const live = r && !['refunded', 'cancelled'].includes(r.status) ? r : null;
  return (
    <div>
      <Title right={<span className="text-[11px] text-black/45">{w('حسب تخصصك وماركاتك', 'Matched to your specialties & makes', 'آپ کی مہارت اور برانڈز کے مطابق')}</span>}>{w('طلبات جديدة', 'New requests', 'نئی درخواستیں')}</Title>
      {s.ws.paused && (
        <div className="mx-4 mb-2 rounded-2xl bg-black/5 p-3 text-[12px] text-black/60 flex items-center gap-2"><Power size={15} />{w('الورشة مغلقة مؤقتاً — لن تصلك طلبات جديدة', 'Workshop temporarily closed — no new requests', 'ورکشاپ عارضی طور پر بند ہے')}</div>
      )}
      <div className="px-4 space-y-2.5">
        <AnimatePresence>
          {live && (
            <motion.button key={live.id} layout initial={{ opacity: 0, y: -40, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              onClick={() => wsOpenRequest(live.id)}
              className={`relative w-full text-start bg-white rounded-3xl p-3 ring-2 ${!s.ws.seen ? 'ring-maroon shadow-[0_12px_30px_-12px_rgba(138,21,56,.6)]' : 'ring-maroon/20'}`}>
              {!s.ws.seen && <span className="absolute -top-2 start-4 bg-maroon text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">{w('جديد', 'NEW', 'نیا')}</span>}
              <ReqRow id={live.id} car={L(live.car)} part={L(live.part)} art="headlight" det={sideLabel(live.answers, w)} ago={w('الآن', 'now', 'ابھی')} sent={s.ws.sentFor[live.id]} />
            </motion.button>
          )}
        </AnimatePresence>
        {MOCK_REQS.map((m) => (
          <button key={m.id} onClick={() => wsOpenRequest(m.id)} className="w-full text-start bg-white rounded-3xl p-3 ring-1 ring-black/5">
            <ReqRow id={m.id} car={L(m.car)} part={L(m.part)} art={m.art} det={L(m.det)} ago={w(`منذ ${m.ago} د`, `${m.ago}m ago`, `${m.ago} منٹ پہلے`)} sent={s.ws.sentFor[m.id]} />
          </button>
        ))}
      </div>
    </div>
  );
}

function sideLabel(ans = {}, w) {
  const p = [];
  if (ans.side === 'right') p.push(w('يمين', 'Right', 'دایاں'));
  if (ans.side === 'left') p.push(w('يسار', 'Left', 'بایاں'));
  if (ans.tech && ans.tech !== 'idk') p.push(ans.tech.toUpperCase());
  return p.join(' · ') || '—';
}

function ReqRow({ id, car, part, art, det, ago, sent }) {
  const { w } = useW();
  return (
    <div className="flex gap-3">
      <div className="w-[68px] h-[68px] rounded-2xl overflow-hidden shrink-0"><PartArt kind={art} broken={art === 'headlight'} className="w-full h-full" /></div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-[Inter] font-bold text-black/40 tracking-wide">{id}</span>
          <span className="text-[11px] text-black/40 flex items-center gap-1"><Clock size={11} />{ago}</span>
        </div>
        <div className="font-bold text-[14px] truncate">{part}</div>
        <div className="text-[12px] text-black/55 truncate">{car} · {det}</div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px]">
          <span className="bg-black/5 rounded-md px-1.5 py-0.5 flex items-center gap-1"><User size={10} />{w('العميل مخفي', 'Customer hidden', 'گاہک پوشیدہ')}</span>
          {sent && <span className="bg-ok/10 text-ok rounded-md px-1.5 py-0.5 font-bold">{w('أرسلت', 'Sent', 'بھیجا')} {sent}</span>}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function RequestDetail() {
  const { s, w, L, rtl } = useW();
  const id = s.ws.openReq;
  const live = s.request?.id === id ? s.request : null;
  const m = MOCK_REQS.find((x) => x.id === id);
  const car = live ? L(live.car) : L(m?.car);
  const part = live ? L(live.part) : L(m?.part);
  const art = live ? 'headlight' : m?.art;
  const det = live ? sideLabel(live.answers, w) : L(m?.det);
  const f = s.ws.form;
  const price = Number(f.price) || 0;
  const com = commission(price, s.tiers);
  const ti = tierIndex(price, s.tiers);
  const sent = s.ws.sentFor[id];
  const priceRef = useRef(null);
  return (
    <div className="pb-4">
      <div className="px-4 pt-3 flex items-center gap-2">
        <button onClick={wsCloseRequest} className="w-8 h-8 rounded-full bg-white ring-1 ring-black/5 grid place-items-center">{rtl ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
        <div className="flex-1"><div className="text-[11px] text-black/40 font-[Inter] font-bold">{id}</div><div className="font-bold text-[14px] leading-tight">{part} · {car}</div></div>
      </div>
      <div className="px-4 mt-2.5 flex gap-2">
        {[0, 1, 2].map((i) => <div key={i} className="flex-1 h-[58px] rounded-xl overflow-hidden"><PartArt kind={art} variant={i} broken={art === 'headlight'} className="w-full h-full" /></div>)}
      </div>
      <div className="px-4 mt-2 flex flex-wrap gap-1.5 text-[11px]">
        <span className="bg-white rounded-md px-2 py-1 ring-1 ring-black/5">{det}</span>
        {live && s.cust.regCard && <span className="bg-white rounded-md px-2 py-1 ring-1 ring-black/5 flex items-center gap-1"><ImageIcon size={10} />{w('صورة الاستمارة مرفقة', 'Registration photo attached', 'رجسٹریشن کی تصویر منسلک')}</span>}
        {live && s.cust.notes && (
          <span className="bg-white rounded-md ps-2 pe-1 py-1 ring-1 ring-black/5 flex items-center gap-1.5">
            <span>“{s.cust.notes}”</span>
            <a href={`https://translate.google.com/?sl=auto&tl=${s.ws.lang}&text=${encodeURIComponent(s.cust.notes)}&op=translate`} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 bg-[#E8F1FB] text-[#1D4F80] rounded px-1.5 py-0.5 font-bold"><Languages size={11} />{w('ترجم', 'Translate', 'ترجمہ')}</a>
          </span>
        )}
        <span className="bg-white rounded-md px-2 py-1 ring-1 ring-black/5 flex items-center gap-1"><Lock size={10} />{w('بيانات العميل مخفية', 'Customer details hidden', 'گاہک کی معلومات پوشیدہ')}</span>
      </div>

      {sent ? (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-4 mt-4 bg-white rounded-3xl p-5 text-center ring-1 ring-ok/30">
          <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} className="w-14 h-14 rounded-full bg-ok text-white grid place-items-center mx-auto"><Check size={30} strokeWidth={3} /></motion.div>
          <div className="mt-3 font-bold text-[16px]">{w('تم إرسال عرضك ✓', 'Offer sent ✓', 'پیشکش بھیج دی گئی ✓')}</div>
          <div className="text-[12.5px] text-black/55 mt-1">{w(<>سعرك <b className="font-[Inter]">{sent}</b> ريال — سنبلغك فور قرار العميل</>, <>Your price QAR <b className="font-[Inter]">{sent}</b> — we’ll notify you when the customer decides</>)}</div>
          <button onClick={() => wsSetTab('offers')} className="mt-3 text-maroon text-[12.5px] font-bold">{w('عرض عروضي', 'View my offers', 'میری پیشکشیں')}</button>
        </motion.div>
      ) : (
        <div className="mx-4 mt-3 bg-white rounded-3xl p-3.5 ring-1 ring-black/5">
          <div className="text-[13px] font-bold">{w('قدّم عرضك', 'Submit your offer', 'اپنی پیشکش دیں')}</div>
          <div className="mt-2 relative">
            <input ref={priceRef} inputMode="decimal" dir="ltr" value={f.price} onChange={(e) => wsForm({ price: e.target.value.replace(/[^\d.]/g, '') })} placeholder="0"
              className="w-full h-14 rounded-2xl bg-[#F6F4F1] ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none px-4 text-[26px] font-[Inter] font-bold text-center" />
            <span className="absolute end-4 top-1/2 -translate-y-1/2 text-[12px] font-bold text-black/40">{w('ريال', 'QAR', 'ریال')}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px] text-center" dir="ltr">
            {s.tiers.map((t, i) => (
              <div key={i} className={`rounded-lg py-1 px-1 transition ${ti === i ? 'bg-maroon text-white font-bold' : 'bg-black/5 text-black/50'}`}>
                <div className="font-[Inter]">{i === 0 ? `≤${t.upTo}` : t.upTo ? `${s.tiers[i - 1].upTo}–${t.upTo}` : `>${s.tiers[i - 1].upTo}`}</div>
                <div className="font-[Inter]">{t.rate}%{t.min ? ` · min ${t.min}` : ''}</div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 rounded-2xl bg-maroon-50/60 ring-1 ring-maroon/10 p-2.5 space-y-1.5 text-[12px]">
            <div className="flex justify-between gap-2"><span className="text-black/60">{w('العمولة (يدفعها العميل عربوناً للمنصة)', 'Commission (paid by customer as deposit)', 'کمیشن (گاہک ایڈوانس میں ادا کرتا ہے)')}</span><motion.span key={com} initial={{ scale: 1.25, color: '#8A1538' }} animate={{ scale: 1, color: '#8A1538' }} className="font-bold shrink-0"><Cur v={fmt2(com)} /></motion.span></div>
            <div className="flex justify-between gap-2"><span className="text-black/60">{w('الباقي الذي تستلمه نقداً', 'Balance you collect in cash', 'باقی رقم جو آپ نقد وصول کریں گے')}</span><motion.span key={'r' + com} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="font-bold text-ok shrink-0"><Cur v={fmt2(Math.max(0, price - com))} /></motion.span></div>
          </div>
          <Seg label={w('نوع القطعة', 'Part type', 'پرزے کی قسم')} value={f.type} onChange={(v) => wsForm({ type: v })} opts={Object.entries(PART_TYPES).map(([k, v]) => [k, w(v.ar, v.en, v.ur)])} />
          <Seg label={w('الحالة', 'Condition', 'حالت')} value={f.condition} onChange={(v) => wsForm({ condition: v })} opts={Object.entries(CONDITIONS).map(([k, v]) => [k, w(v.ar, v.en, v.ur)])} />
          <Seg label={w('الضمان', 'Warranty', 'وارنٹی')} value={f.warranty} onChange={(v) => wsForm({ warranty: v })} cols={3} opts={[[0, w('بدون', 'None', 'نہیں')], [3, w('3 أيام', '3 days', '3 دن')], [7, w('أسبوع', '1 week', 'ایک ہفتہ')], [14, w('أسبوعان', '2 weeks', 'دو ہفتے')], [30, w('شهر', '1 month', 'ایک مہینہ')], [90, w('3 أشهر', '3 months', '3 مہینے')]]} />
          <div className="mt-3 text-[12px] font-bold">{w('رقم القطعة (اختياري)', 'Part number (optional)', 'پارٹ نمبر (اختیاری)')}</div>
          <div className="mt-1 relative">
            <Hash size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-black/35" />
            <input dir="ltr" value={f.partNo} onChange={(e) => wsForm({ partNo: e.target.value.slice(0, 30) })} placeholder="81130-XXXXX"
              className={`w-full h-10 rounded-xl bg-[#F6F4F1] ring-1 outline-none ps-8 pe-3 text-[13px] font-[Inter] ${partNoLooksLikePhone(f.partNo) ? 'ring-red-300' : 'ring-black/10 focus:ring-2 focus:ring-maroon'}`} />
          </div>
          {partNoLooksLikePhone(f.partNo) && <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-red-600 font-bold"><AlertTriangle size={13} />{w('رقم القطعة لا يقبل رقم جوال', 'Part number cannot be a phone number', 'پارٹ نمبر فون نمبر نہیں ہو سکتا')}</div>}
          <div className="mt-3 flex items-center gap-2">
            {Array.from({ length: f.photos }).map((_, i) => <div key={i} className="w-11 h-11 rounded-lg overflow-hidden"><PartArt kind={art} variant={i + 1} className="w-full h-full" /></div>)}
            <button onClick={() => wsForm({ photos: Math.min(f.photos + 1, 5) })} className="w-11 h-11 rounded-lg border-2 border-dashed border-black/15 grid place-items-center text-black/40"><Camera size={16} /></button>
            <span className="text-[10.5px] text-black/40 leading-tight">{w('تُضاف علامة CARVO المائية تلقائياً', 'CARVO watermark added automatically', 'CARVO واٹر مارک خودکار')}</span>
          </div>
          <div className="mt-3 text-[12px] font-bold">{w('ملاحظات', 'Notes', 'نوٹس')}</div>
          <textarea value={f.notes} onChange={(e) => wsSetNotes(e.target.value)} rows={2} placeholder={w('مثال: القطعة مفحوصة وجاهزة', 'e.g. tested and ready', 'مثلاً: چیک شدہ اور تیار')}
            className={`mt-1 w-full rounded-xl bg-[#F6F4F1] ring-1 outline-none p-2.5 text-[12.5px] resize-none ${f.notesFlag ? 'ring-red-300' : 'ring-black/10 focus:ring-maroon'}`} />
          <AnimatePresence>
            {f.notesFlag && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1 flex items-center gap-1.5 text-[11.5px] text-red-600 font-bold">
                <AlertTriangle size={13} />{w('يُمنع مشاركة أرقام التواصل', 'Sharing contact numbers is not allowed', 'رابطہ نمبر شیئر کرنا منع ہے')}
              </motion.div>
            )}
          </AnimatePresence>
          <button disabled={!price || partNoLooksLikePhone(f.partNo)} onClick={wsSubmitOffer} className="mt-3 w-full h-12 rounded-2xl bg-maroon text-white font-bold flex items-center justify-center gap-2 disabled:opacity-40 shadow-[0_10px_24px_-10px_rgba(138,21,56,.8)] active:scale-[.98] transition">
            <Send size={16} />{w('إرسال العرض', 'Send offer', 'پیشکش بھیجیں')}
          </button>
        </div>
      )}
    </div>
  );
}

function Seg({ label, value, onChange, opts, cols }) {
  return (
    <div className="mt-3">
      <div className="text-[12px] font-bold mb-1.5">{label}</div>
      <div className={`${cols ? 'grid grid-cols-3' : 'flex'} gap-1 bg-[#F0EEEA] rounded-xl p-1`}>
        {opts.map(([k, l]) => (
          <button key={k} onClick={() => onChange(k)} className={`relative flex-1 h-8 rounded-lg text-[11px] font-bold px-1 leading-tight ${value === k ? 'text-ink' : 'text-black/45'}`}>
            {value === k && <motion.span layoutId={'seg' + label} className="absolute inset-0 bg-white rounded-lg shadow-sm" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
            <span className="relative">{l}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function OffersTab() {
  const { s, w, L } = useW();
  const r = s.request;
  const mine = r && s.ws.sentFor[r.id];
  const status = !r ? null
    : r.status === 'completed' && s.cust.selectedId === 'O-1265' ? ['completed', w('مكتمل ✓', 'Completed ✓', 'مکمل ✓')]
    : r.status === 'confirmed' && s.cust.selectedId === 'O-1265' ? ['won', w('تم قبول عرضك ✓', 'Accepted ✓', 'قبول ✓')]
    : r.status === 'refunded' ? ['lost', w('ملغى بعد المعاينة', 'Cancelled after inspection', 'منسوخ')]
    : r.status === 'cancelled' ? ['lost', r.cancelBy === 'noshow' ? w('ملغى لعدم الحضور', 'Cancelled — no-show', 'منسوخ') : w('ألغيت الصفقة', 'You cancelled', 'منسوخ')]
    : (r.status === 'confirmed' || r.status === 'completed') ? ['lost', w('اختار العميل عرضاً آخر', 'Customer chose another offer', 'دوسری پیشکش منتخب')]
    : ['pending', w('بانتظار قرار العميل', 'Awaiting customer', 'گاہک کا انتظار')];
  const pill = { pending: 'bg-warn/15 text-[#9A6410]', won: 'bg-maroon text-white', completed: 'bg-ok/10 text-ok', lost: 'bg-black/5 text-black/50' };
  const mock = [
    ['O-1241', 'P-121', w('الصدام الأمامي', 'Front bumper'), 1150, ['pending', w('بانتظار قرار العميل', 'Awaiting customer', 'گاہک کا انتظار')]],
    ['O-1230', 'P-117', w('غطاء المحرك', 'Hood'), 900, ['lost', w('لم يُختر', 'Not chosen', 'منتخب نہیں')]],
    ['O-1219', 'P-112', w('الدينمو', 'Alternator'), 420, ['completed', w('مكتمل ✓', 'Completed ✓', 'مکمل ✓')]],
  ];
  return (
    <div>
      <Title>{w('عروضي', 'My offers', 'میری پیشکشیں')}</Title>
      <div className="px-4 space-y-2.5">
        {mine && (
          <motion.div layout initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-3.5 ring-2 ring-maroon/20">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-[Inter] font-bold text-black/40">O-1265 · {r.id}</span>
              <span className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${pill[status[0]]}`}>{status[1]}</span>
            </div>
            <div className="mt-1 flex items-end justify-between">
              <div><div className="font-bold">{L(r.part)}</div><div className="text-[12px] text-black/50">{L(r.car)}</div></div>
              <div className="text-[20px] text-maroon"><Cur v={mine} /></div>
            </div>
          </motion.div>
        )}
        {mock.map(([oid, rid, part, price, st]) => (
          <div key={oid} className="bg-white rounded-3xl p-3.5 ring-1 ring-black/5">
            <div className="flex items-center justify-between"><span className="text-[11px] font-[Inter] font-bold text-black/40">{oid} · {rid}</span><span className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${pill[st[0]]}`}>{st[1]}</span></div>
            <div className="mt-1 flex items-end justify-between"><div className="font-bold">{part}</div><div className="text-[17px]"><Cur v={fmt(price)} /></div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function PrepTab() {
  const { s, w, L } = useW();
  const d = s.ws.deal;
  const ws = s.ws;
  const now = useNow();
  if (!d) {
    return (
      <div className="h-full grid place-items-center text-center px-10 pt-24">
        <div><div className="w-16 h-16 rounded-3xl bg-black/5 grid place-items-center mx-auto"><PackageCheck size={28} className="text-black/30" /></div>
          <div className="mt-3 font-bold">{w('لا توجد طلبات تجهيز', 'No orders to prepare', 'کوئی آرڈر نہیں')}</div>
          <div className="text-[12px] text-black/45 mt-1">{w('عندما يدفع العميل العربون تظهر الصفقة هنا', 'Deals appear here once a customer pays the deposit', 'ڈپازٹ کے بعد سودا یہاں ظاہر ہوگا')}</div></div>
      </div>
    );
  }
  if (d.status === 'cancelled') {
    return (
      <div className="px-4 pt-4">
        <div className="bg-white rounded-3xl p-4 ring-1 ring-red-200">
          <div className="flex items-center gap-2 text-red-600 font-bold"><XCircle size={18} />{w(`ألغى العميل الصفقة ${d.reqId}`, `Customer cancelled ${d.reqId}`, `گاہک نے منسوخ کیا ${d.reqId}`)}</div>
          <div className="mt-2 text-[13px] text-black/65">{w('السبب:', 'Reason:', 'وجہ:')} <b>{L(d.reason)}</b></div>
          <div className="mt-2 text-[12px] text-black/50">{w('يُرد العربون للعميل · القطعة تعود لمخزونك', 'Deposit refunded · part returns to your stock', 'ڈپازٹ واپس · پرزہ اسٹاک میں')}</div>
        </div>
      </div>
    );
  }
  if (d.status === 'ws_cancelled' || d.status === 'noshow') {
    return (
      <div className="px-4 pt-4">
        <div className="bg-white rounded-3xl p-4 ring-1 ring-black/10">
          <div className="flex items-center gap-2 font-bold">{d.status === 'noshow' ? <UserX size={18} className="text-black/60" /> : <Ban size={18} className="text-red-600" />}
            {d.status === 'noshow' ? w(`ألغيت الحجز ${d.reqId} لعدم الحضور`, `You cancelled ${d.reqId} — no-show`, `${d.reqId} منسوخ — گاہک نہیں آیا`) : w(`ألغيت الصفقة ${d.reqId}`, `You cancelled ${d.reqId}`, `آپ نے ${d.reqId} منسوخ کیا`)}</div>
          <div className="mt-2 text-[13px] text-black/65">{w('السبب:', 'Reason:', 'وجہ:')} <b>{w(d.reason.ar, d.reason.en, d.reason.ur)}</b></div>
          <div className="mt-2 text-[12px] text-black/50">{d.status === 'noshow' ? w('يُرد العربون للعميل · تم إبلاغ العميل وإدارة CARVO · القطعة تعود لمخزونك', 'Deposit refunded · customer and CARVO admin notified · part returns to your stock', 'ڈپازٹ واپس · گاہک اور CARVO کو اطلاع') : w('يُرد العربون للعميل · تم إبلاغ إدارة CARVO · القطعة تعود لمخزونك', 'Deposit refunded · CARVO admin notified · part returns to your stock', 'ڈپازٹ واپس · CARVO کو اطلاع · پرزہ اسٹاک میں')}</div>
        </div>
      </div>
    );
  }
  const done = d.status === 'completed';
  const left = 5 - ws.attempts;
  const noShowLeft = noShowReadyAt(s) - now;
  return (
    <div className="px-4 pt-3">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className={`rounded-3xl p-3.5 text-white relative overflow-hidden ${done ? 'bg-gradient-to-br from-ok to-[#137552]' : 'bg-gradient-to-br from-maroon to-[#4A0B1E]'}`}>
        <div className="absolute -top-10 -end-8 w-32 h-32 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-center justify-between">
          <span className="font-bold text-[15px] flex items-center gap-1.5">{done ? <CheckCircle2 size={17} /> : <PackageCheck size={17} />}{done ? w(`اكتملت الصفقة ${d.reqId} ✓`, `Deal ${d.reqId} completed ✓`, `سودا مکمل ${d.reqId} ✓`) : w(`صفقة مؤكدة ${d.reqId}`, `Deal confirmed ${d.reqId}`, `سودا پکا ${d.reqId}`)}</span>
          <span className="text-[10.5px] font-[Inter] bg-white/15 rounded-full px-2 py-0.5">{d.offerId}</span>
        </div>
        <div className="relative mt-2 grid grid-cols-2 gap-2 text-[12px]">
          <div className="bg-white/10 rounded-xl p-2"><div className="text-white/60 text-[10.5px]">{w('العميل', 'Customer', 'گاہک')}</div><div className="font-bold">{w(CUSTOMER.ar, CUSTOMER.en, CUSTOMER.en)}</div></div>
          <div className="bg-white/10 rounded-xl p-2"><div className="text-white/60 text-[10.5px]">{done ? w('استلمت نقداً', 'Collected cash', 'نقد وصول') : w('استلم منه نقداً', 'Collect in cash', 'نقد وصول کریں')}</div><div className="font-bold text-[14px]"><Cur v={fmt2(d.rest)} /></div></div>
        </div>
        {!done && <div className="relative mt-2 text-[11.5px] text-white/75 flex items-center gap-1.5"><Info size={13} />{w('العمولة دُفعت مسبقاً من العميل — لا شيء مستحق عليك', 'Commission prepaid by customer — nothing due from you', 'کمیشن پہلے ادا شدہ')}</div>}
      </motion.div>

      {!done && (ws.locked ? (
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 bg-white rounded-3xl p-5 text-center ring-2 ring-red-200">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 grid place-items-center mx-auto"><Lock size={26} /></div>
          <div className="mt-3 font-bold text-red-600 text-[16px]">{w('مقفل لمدة ساعة', 'Locked for 1 hour', 'ایک گھنٹے کے لیے مقفل')}</div>
          <div className="text-[12px] text-black/55 mt-1">{w('5 محاولات خاطئة — تم إبلاغ فريق CARVO', '5 wrong attempts — CARVO team notified', '5 غلط کوششیں')}</div>
          <div className="mt-2 font-[Inter] font-bold text-[22px] tabular-nums" dir="ltr">{hms(3600000 - (now - (ws.lockedAt || now)))}</div>
          <button onClick={wsUnlock} className="mt-2 text-[11px] text-black/35 underline">{w('(فك القفل — للعرض فقط)', '(unlock — demo only)', '(ڈیمو)')}</button>
        </motion.div>
      ) : (
        <div className="mt-3">
          <div className="text-center text-[13px] font-bold">{w('أدخل كود الاستلام من العميل', "Enter the customer's pickup code", 'گاہک کا پک اپ کوڈ درج کریں')}</div>
          <div className="text-center text-[11px] text-black/45">{w('بعد المعاينة واستلام الباقي نقداً', 'After inspection and cash payment', 'معائنہ اور نقد ادائیگی کے بعد')}</div>
          <div key={ws.pinErrKey} className={`mt-2.5 flex justify-center gap-2.5 ${ws.pinErrKey ? 'shake' : ''}`} dir="ltr">
            {[0, 1, 2, 3].map((i) => {
              const dd = ws.pin[i];
              return (
                <div key={i} className={`w-12 h-14 rounded-2xl grid place-items-center text-[26px] font-[Inter] font-extrabold bg-white transition ${dd ? 'ring-2 ring-maroon' : ws.attempts && !ws.pin ? 'ring-2 ring-red-300' : 'ring-1 ring-black/10'}`}>
                  <AnimatePresence>{dd && <motion.span initial={{ scale: 0, y: 8 }} animate={{ scale: [0, 1.3, 1], y: 0 }} transition={{ duration: 0.25 }}>{dd}</motion.span>}</AnimatePresence>
                </div>
              );
            })}
          </div>
          <div className="h-5 mt-1 text-center text-[11.5px] font-bold text-red-600">
            {ws.attempts > 0 && w(`كود خاطئ — المحاولات المتبقية: ${left}`, `Wrong code — ${left} attempts left`, `غلط کوڈ — باقی کوششیں: ${left}`)}
          </div>
          <div className="mt-1 grid grid-cols-3 gap-2 px-6" dir="ltr">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => k === '' ? <div key={i} /> : (
              <motion.button key={i} whileTap={{ scale: 0.88, backgroundColor: '#F5DCE3' }} onClick={() => (k === 'del' ? wsPinDel() : wsPinPress(k))}
                className="h-[46px] rounded-2xl bg-white ring-1 ring-black/5 text-[20px] font-[Inter] font-semibold grid place-items-center shadow-[0_2px_0_rgba(0,0,0,.04)]">
                {k === 'del' ? <Delete size={20} /> : k}
              </motion.button>
            ))}
          </div>
        </div>
      ))}
      {!done && d.pickupReported && (
        <div className="mt-3 rounded-2xl bg-[#E8F1FB] text-[#1D4F80] ring-1 ring-[#BFD6EE] px-3 py-2.5 text-[12px] font-semibold flex gap-2">
          <Info size={15} className="shrink-0 mt-0.5" />{w('أبلغت أن العميل استلم القطعة — تم إشعار العميل، وبانتظار تأكيد إدارة CARVO', 'You reported the customer picked up the part — customer notified, awaiting CARVO admin confirmation', 'آپ نے وصولی کی اطلاع دی — CARVO کی تصدیق کا انتظار')}
        </div>
      )}
      {!done && (
        <div className="mt-4 space-y-2">
          {!d.pickupReported && (
            <button onClick={() => wsOpenSheet('picked')} className="w-full h-12 rounded-2xl bg-ink text-white text-[13.5px] font-bold flex items-center justify-center gap-2 active:scale-[.98] transition">
              <PackageCheck size={17} />{w('العميل استلم القطعة', 'Customer picked up the part', 'گاہک نے پرزہ لے لیا')}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => wsOpenSheet('cancel')} className="h-11 rounded-2xl bg-white ring-1 ring-red-200 text-red-600 text-[12.5px] font-bold flex items-center justify-center gap-1.5">
              <Ban size={15} />{w('إلغاء الصفقة', 'Cancel deal', 'سودا منسوخ')}
            </button>
            <button disabled={noShowLeft > 0} onClick={() => wsOpenSheet('noshow')} className="h-11 rounded-2xl bg-white ring-1 ring-black/10 text-[12.5px] font-bold flex items-center justify-center gap-1.5 disabled:text-black/30 leading-tight px-1">
              {noShowLeft > 0 ? <Lock size={14} /> : <UserX size={15} />}{w('إلغاء لعدم الحضور', 'No-show cancel', 'گاہک نہیں آیا')}
            </button>
          </div>
          {noShowLeft > 0 && (
            <div className="text-center text-[11px] text-black/45">
              {w('إلغاء لعدم الحضور متاح بعد', 'No-show cancel available in', 'دستیاب ہوگا')} <span className="font-[Inter] font-bold tabular-nums" dir="ltr">{hms(noShowLeft)}</span>
              <button onClick={wsSkip48h} className="ms-1.5 text-black/35 underline">{w(`(تقديم الوقت ${s.timersCfg.showUpHours} ساعة — للعرض فقط)`, `(skip ${s.timersCfg.showUpHours}h — demo only)`, '(ڈیمو)')}</button>
            </div>
          )}
        </div>
      )}
      {done && (
        <div className="mt-4 bg-white rounded-3xl p-4 text-center ring-1 ring-ok/30">
          <div className="text-ok font-bold">{d.closedByAdmin ? w('أكدت إدارة CARVO استلام العميل ✓', 'CARVO admin confirmed the pickup ✓', 'CARVO نے وصولی کی تصدیق کی ✓') : w('تم التحقق من الكود 4827 ✓', 'Code 4827 verified ✓', 'کوڈ 4827 تصدیق شدہ ✓')}</div>
          <div className="text-[12px] text-black/50 mt-1">{w('أُضيفت الصفقة إلى سجلك', 'Deal added to your history', 'سودا تاریخ میں شامل')}</div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
function HistoryTab() {
  const { s, w, L } = useW();
  const r = s.request;
  const done = r?.status === 'completed' && s.ws.deal?.status === 'completed';
  const extra = done ? s.ws.deal.price : 0;
  const deals = [
    ...(done ? [{ id: r.id, part: L(r.part), price: s.ws.deal.price, rating: s.cust.ratingSent ? s.cust.rating : null, isNew: true }] : []),
    { id: 'P-112', part: w('الدينمو', 'Alternator'), price: 420, rating: 5 },
    { id: 'P-104', part: w('مصباح خلفي', 'Tail light'), price: 190, rating: 4 },
    { id: 'P-097', part: w('ناقل الحركة', 'Gearbox'), price: 2600, rating: 5 },
  ];
  return (
    <div>
      <Title>{w('سجل الصفقات', 'Deal history', 'سودوں کی تاریخ')}</Title>
      <div className="px-4 grid grid-cols-3 gap-2">
        {[[Wallet, w('مبيعات الشهر', 'Month sales', 'ماہانہ فروخت'), fmt(6840 + extra)], [PackageCheck, w('صفقات', 'Deals', 'سودے'), 23 + (done ? 1 : 0)], [Star, w('التقييم', 'Rating', 'ریٹنگ'), '4.8']].map(([I, l, v], i) => (
          <div key={i} className="bg-white rounded-2xl p-2.5 ring-1 ring-black/5"><I size={15} className="text-maroon" /><div className="mt-1.5 font-[Inter] font-bold text-[16px]">{v}</div><div className="text-[10.5px] text-black/45">{l}</div></div>
        ))}
      </div>
      <AnimatePresence>
        {s.ws.newRating && (
          <motion.div initial={{ opacity: 0, scale: 0.9, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="mx-4 mt-3 rounded-3xl p-3.5 bg-gradient-to-br from-[#FFF5DE] to-white ring-1 ring-warn/40 shadow-[0_12px_30px_-16px_rgba(232,163,61,.8)]">
            <div className="flex items-center justify-between"><span className="font-bold text-[14px]">{w('تقييم جديد', 'New rating', 'نئی ریٹنگ')}</span><Stars value={s.cust.rating} size={15} /></div>
            <div className="text-[12.5px] text-black/65 mt-1">{w(`قيّمك ${CUSTOMER.ar} بـ ${s.cust.rating} من 5 نجوم`, `${CUSTOMER.en} rated you ${s.cust.rating} of 5 stars`, `${CUSTOMER.en} نے ${s.cust.rating}/5 ریٹنگ دی`)}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="px-4 mt-3 space-y-2">
        {deals.map((d) => (
          <motion.div layout key={d.id} initial={d.isNew ? { opacity: 0, x: 30 } : false} animate={{ opacity: 1, x: 0 }} className={`bg-white rounded-2xl p-3 flex items-center gap-3 ring-1 ${d.isNew ? 'ring-ok/40' : 'ring-black/5'}`}>
            <div className="w-10 h-10 rounded-xl bg-ok/10 text-ok grid place-items-center"><Check size={18} /></div>
            <div className="flex-1 min-w-0"><div className="text-[11px] font-[Inter] text-black/40">{d.id}</div><div className="font-bold text-[13px] truncate">{d.part}</div></div>
            <div className="text-end"><div className="text-[13px]"><Cur v={fmt(d.price)} /></div>{d.rating ? <Stars value={d.rating} size={10} /> : <span className="text-[10px] text-black/35">{w('بانتظار التقييم', 'Awaiting rating', 'ریٹنگ کا انتظار')}</span>}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
function SettingsTab() {
  const { s, w } = useW();
  const ws = s.ws;
  const Row = ({ icon: I, title, sub, right }) => (
    <div className="flex items-center gap-3 p-3">
      <div className="w-9 h-9 rounded-xl bg-black/5 grid place-items-center"><I size={17} /></div>
      <div className="flex-1 min-w-0"><div className="font-bold text-[13px]">{title}</div>{sub && <div className="text-[11.5px] text-black/45">{sub}</div>}</div>
      {right}
    </div>
  );
  return (
    <div>
      <Title>{w('الإعدادات', 'Settings', 'ترتیبات')}</Title>
      <div className="px-4 space-y-3">
        <div className="bg-white rounded-3xl p-3 ring-1 ring-black/5">
          <div className="flex items-center gap-2 text-[13px] font-bold mb-2"><Globe size={16} />{w('لغة التطبيق', 'App language', 'ایپ کی زبان')}</div>
          <div className="flex gap-1 bg-[#F0EEEA] rounded-xl p-1">
            {[['ar', 'العربية'], ['en', 'English'], ['ur', 'اردو']].map(([k, l]) => (
              <button key={k} onClick={() => wsSetLang(k)} className={`relative flex-1 h-9 rounded-lg text-[13px] font-bold ${ws.lang === k ? 'text-ink' : 'text-black/45'}`}>
                {ws.lang === k && <motion.span layoutId="wslang" className="absolute inset-0 bg-white rounded-lg shadow-sm" />}
                <span className="relative">{l}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-3xl ring-1 ring-black/5 divide-y divide-black/5">
          <Row icon={Power} title={w('إغلاق مؤقت', 'Temporary closure', 'عارضی بندش')} sub={ws.paused ? w('لن تصلك طلبات جديدة', 'You won’t receive new requests', 'نئی درخواستیں نہیں آئیں گی') : w('أوقف استقبال الطلبات مؤقتاً', 'Pause incoming requests', 'درخواستیں روکیں')} right={<Toggle on={ws.paused} onClick={() => setWs({ paused: !ws.paused })} />} />
          <Row icon={Bell} title={w('الإشعارات', 'Notifications', 'اطلاعات')} sub={ws.notifOn ? w('مفعّلة', 'On', 'فعال') : w('مقفلة', 'Off', 'بند')} right={<Toggle on={ws.notifOn} onClick={() => setWs({ notifOn: !ws.notifOn, banner: ws.notifOn })} />} />
          <Row icon={Clock} title={w('ساعات العمل', 'Working hours', 'اوقات کار')} sub={w('السبت – الخميس · 7ص – 9م', 'Sat–Thu · 7AM – 9PM', 'ہفتہ – جمعرات')} right={<ChevronLeft size={16} className="text-black/30" />} />
          <Row icon={Car} title={w('التخصصات والماركات', 'Specialties & makes', 'مہارت اور برانڈز')} sub={w('تويوتا · لكزس · نيسان — الإضاءة والهيكل', 'Toyota · Lexus · Nissan — Lighting & body', 'ٹویوٹا · لیکسس · نسان — لائٹس اور باڈی')} right={<ChevronLeft size={16} className="text-black/30" />} />
          <Row icon={Percent} title={w('شرائح العمولة', 'Commission tiers', 'کمیشن')} sub={s.tiers.map((t) => `${t.rate}%`).join(' · ')} right={null} />
        </div>
        <div className="bg-white rounded-3xl ring-1 ring-black/5"><Row icon={LogOut} title={<span className="text-red-600">{w('تسجيل الخروج', 'Log out', 'لاگ آؤٹ')}</span>} /></div>
        <button onClick={openWsReg} className="w-full bg-white rounded-3xl ring-1 ring-dashed ring-maroon/30 p-3 flex items-center gap-3 text-start">
          <div className="w-9 h-9 rounded-xl bg-maroon-50 text-maroon grid place-items-center"><Store size={17} /></div>
          <div className="flex-1"><div className="font-bold text-[13px]">{w('شاشة تسجيل ورشة جديدة', 'New workshop sign-up screen', 'نئی ورکشاپ رجسٹریشن')}</div><div className="text-[11.5px] text-black/45">{w('للعرض: كيف تسجّل ورشة نفسها', 'Demo: how a workshop signs itself up', 'ڈیمو')}</div></div>
          <ChevronLeft size={16} className="text-black/30" />
        </button>
      </div>
    </div>
  );
}

function SuccessOverlay() {
  const { s, w } = useW();
  const d = s.ws.deal;
  return (
    <AnimatePresence>
      {s.ws.successOpen && d && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 bg-gradient-to-b from-ok to-[#0E6E4A] text-white flex flex-col items-center justify-center text-center px-8">
          <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} transition={{ duration: 0.6 }} className="w-24 h-24 rounded-full bg-white text-ok grid place-items-center shadow-2xl"><Check size={52} strokeWidth={3} /></motion.div>
          <div className="mt-6 text-[26px] font-bold">{w('اكتملت الصفقة ✓', 'Deal completed ✓', 'سودا مکمل ✓')}</div>
          <div className="mt-2 text-white/80 text-[14px]">{d.reqId} · {w('استلمت', 'Collected', 'وصول')} <span className="font-[Inter] font-bold">{fmt2(d.rest)}</span> {w('ريال نقداً', 'QAR cash', 'ریال نقد')}</div>
          <button onClick={wsCloseSuccess} className="mt-8 h-12 px-10 rounded-2xl bg-white text-ok font-bold">{w('تم', 'Done', 'ٹھیک ہے')}</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------------
// Confirmation sheets for the three deal actions
// ------------------------------------------------------------------
function WsSheet() {
  const { s, w } = useW();
  const ws = s.ws;
  const d = ws.deal;
  const open = ws.sheet && d?.status === 'confirmed';
  const cfg = {
    cancel: {
      icon: Ban, tone: 'text-red-600 bg-red-50',
      title: w(`إلغاء الصفقة ${d?.reqId}؟`, `Cancel deal ${d?.reqId}?`, `سودا ${d?.reqId} منسوخ کریں؟`),
      warn: w('سيُرد العربون للعميل، ويُحسب الإلغاء في سجلك', 'The deposit will be refunded to the customer, and the cancellation counts on your record', 'ڈپازٹ گاہک کو واپس ہوگا، اور منسوخی آپ کے ریکارڈ میں شمار ہوگی'),
      cta: w('تأكيد الإلغاء', 'Confirm cancellation', 'منسوخی کی تصدیق'), action: wsCancelDeal, needReason: true, danger: true,
    },
    noshow: {
      icon: UserX, tone: 'text-black/70 bg-black/5',
      title: w(`إلغاء ${d?.reqId} لعدم حضور العميل؟`, `Cancel ${d?.reqId} — customer no-show?`, `${d?.reqId} — گاہک نہیں آیا؟`),
      warn: w('سيُرد العربون للعميل، ويُحسب الإلغاء في سجلك', 'The deposit will be refunded to the customer, and the cancellation counts on your record', 'ڈپازٹ گاہک کو واپس ہوگا، اور منسوخی آپ کے ریکارڈ میں شمار ہوگی'),
      cta: w('تأكيد الإلغاء', 'Confirm cancellation', 'منسوخی کی تصدیق'), action: wsCancelNoShow, danger: true,
    },
    picked: {
      icon: PackageCheck, tone: 'text-ink bg-black/5',
      title: w('هل سلّمت القطعة فعلاً بدون كود؟', 'Did you really hand over the part without the code?', 'کیا آپ نے واقعی کوڈ کے بغیر پرزہ دے دیا؟'),
      warn: w('ستتواصل الإدارة مع العميل للتأكد', 'CARVO admin will contact the customer to confirm', 'انتظامیہ تصدیق کے لیے گاہک سے رابطہ کرے گی'),
      cta: w('نعم، استلم القطعة', 'Yes, picked up', 'ہاں، لے لیا'), action: wsReportPickup,
    },
  }[ws.sheet] || {};
  const I = cfg.icon;
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/45" onClick={wsCloseSheet} />
          <motion.div initial={{ y: 420 }} animate={{ y: 0 }} exit={{ y: 420 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }} className="absolute bottom-0 inset-x-0 bg-[#F3F2F0] rounded-t-[32px] p-4 pb-9">
            <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
            <div className="flex items-center gap-2.5">
              <div className={`w-10 h-10 rounded-2xl grid place-items-center ${cfg.tone}`}><I size={20} /></div>
              <div className="text-[16px] font-bold leading-snug">{cfg.title}</div>
            </div>
            <div className="mt-3 flex gap-2 text-[12px] leading-relaxed bg-warn/10 text-[#7A4E08] rounded-xl px-3 py-2.5"><AlertTriangle size={15} className="shrink-0 mt-0.5" />{cfg.warn}</div>
            {cfg.needReason && (
              <div className="mt-3 space-y-1.5">
                <div className="text-[12.5px] font-bold">{w('سبب الإلغاء', 'Cancellation reason', 'منسوخی کی وجہ')}</div>
                {WS_CANCEL_REASONS.map((r) => (
                  <button key={r.id} onClick={() => wsPickCancelReason(r.id)} className={`w-full p-3 rounded-2xl text-start flex items-center gap-3 transition ${ws.cancelReason === r.id ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/10'}`}>
                    <span className={`w-5 h-5 rounded-full ring-2 grid place-items-center ${ws.cancelReason === r.id ? 'ring-maroon' : 'ring-black/20'}`}>{ws.cancelReason === r.id && <span className="w-2.5 h-2.5 rounded-full bg-maroon" />}</span>
                    <span className="text-[13px] font-semibold">{w(r.ar, r.en, r.ur)}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={wsCloseSheet} className="h-12 rounded-2xl bg-white ring-1 ring-black/10 font-bold text-[14px]">{w('تراجع', 'Go back', 'واپس')}</button>
              <button disabled={cfg.needReason && !ws.cancelReason} onClick={cfg.action} className={`h-12 rounded-2xl font-bold text-[14px] text-white disabled:opacity-40 ${cfg.danger ? 'bg-red-600' : 'bg-ink'}`}>{cfg.cta}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------------
// 3.2: workshop self-registration (4 short steps)
// ------------------------------------------------------------------
// top-level so inputs keep focus while typing
function In({ k, label, opt, dir, type = 'text', ph, err, hint }) {
  const { s, w } = useW();
  const r = s.wsReg;
  const errs = r.status ? {} : wsRegErrors(r);
  const E = (x) => r.tried && errs[x];
  return (
    <div className="mt-3">
      <div className="text-[12px] font-bold mb-1">{label}{opt ? <span className="text-black/40 font-semibold"> ({w('اختياري', 'optional', 'اختیاری')})</span> : <span className="text-red-600"> *</span>}</div>
      <input type={type} dir={dir} value={r[k]} onChange={(e) => wsRegSet({ [k]: e.target.value })} placeholder={ph}
        className={`w-full h-10 rounded-xl bg-white ring-1 outline-none px-3 text-[13px] ${E(k) ? 'ring-red-300' : 'ring-black/10 focus:ring-2 focus:ring-maroon'}`} />
      {E(k) && err && <div className="mt-1 text-[11px] text-red-600 font-bold">{typeof err === 'function' ? err(errs[k]) : err}</div>}
      {hint && <div className="mt-1 text-[11px] text-black/45">{hint}</div>}
    </div>
  );
}
const MAKE_SPEC = (m) => m.origin; // jp/kr/us/eu/cn — matches SPECIALTIES ids
function WsRegister() {
  const { s, w, rtl } = useW();
  const r = s.wsReg;
  if (!r) return null;
  const errs = r.status ? {} : wsRegErrors(r);
  const E = (k) => r.tried && errs[k];
  const L3 = (o) => w(o.ar, o.en, o.ur);
  const titles = [w('المنشأة والسجل التجاري', 'Business & CR', 'کاروبار اور رجسٹریشن'), w('الموقع والتواصل', 'Location & contact', 'مقام اور رابطہ'), w('التخصصات والماركات', 'Specialties & makes', 'مہارت اور برانڈز'), w('اللغة والحساب', 'Language & account', 'زبان اور اکاؤنٹ')];
  const toggleSpec = (id) => wsRegSet((x) => {
    const on = x.specialties.includes(id);
    const specialties = on ? x.specialties.filter((v) => v !== id) : [...x.specialties, id];
    const makes = on ? x.makes.filter((m) => MAKE_SPEC(MAKES.find((mm) => mm.id === m)) !== id) : x.makes;
    return { specialties, makes };
  });
  const shownMakes = MAKES.filter((m) => (r.specialties.includes(m.origin)) && (!r.makeQuery || (m.ar + m.en).toLowerCase().includes(r.makeQuery.toLowerCase())));
  return (
    <motion.div initial={{ x: rtl ? '-100%' : '100%' }} animate={{ x: 0 }} className="absolute inset-0 z-50 bg-[#F3F2F0] flex flex-col">
      <div className="bg-ink text-white pt-[54px] pb-3 px-4 shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => (r.step && !r.status ? wsRegSet({ step: r.step - 1, tried: false }) : closeWsReg())} className="w-8 h-8 rounded-full bg-white/10 grid place-items-center">{rtl ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
          <div className="flex-1"><div className="font-bold text-[15px]">{w('تسجيل ورشة جديدة', 'Register a workshop', 'ورکشاپ رجسٹر کریں')}</div>{!r.status && <div className="text-[11.5px] text-white/55">{w('الخطوة', 'Step', 'مرحلہ')} {r.step + 1}/4 · {titles[r.step]}</div>}</div>
        </div>
        {!r.status && <div className="mt-2.5 flex gap-1">{titles.map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full ${i <= r.step ? 'bg-maroon-400 bg-[#E05A82]' : 'bg-white/15'}`} />)}</div>}
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-28">
        {r.status ? (
          <div className="pt-10 text-center">
            <div className={`w-16 h-16 rounded-3xl mx-auto grid place-items-center ${r.status === 'active' ? 'bg-ok text-white' : 'bg-warn/20 text-[#9A6410]'}`}>{r.status === 'active' ? <Check size={30} /> : <Clock size={30} />}</div>
            <div className="mt-4 font-bold text-[18px]">{r.status === 'active' ? w('تم تفعيل ورشتك ✓', 'Your workshop is active ✓', 'ورکشاپ فعال ✓') : r.status === 'pending' ? w('طلبك قيد المراجعة', 'Your sign-up is under review', 'زیر جائزہ') : w('حالة الحساب: ', 'Account status: ', 'حالت: ') + r.status}</div>
            <div className="mt-1.5 text-[12.5px] text-black/55 leading-relaxed px-4">{r.status === 'pending' ? w('ستراجع إدارة CARVO سجلك التجاري وتوافق على الورشة، ويصلك إشعار عند القبول.', 'CARVO admin will review your CR and approve the workshop. You will be notified.', 'CARVO انتظامیہ منظوری دے گی۔') : w('ستبدأ الطلبات المطابقة لتخصصك بالوصول.', 'Matching requests will start arriving.', 'درخواستیں آنا شروع ہوں گی۔')}</div>
            <div className="mt-2 text-[11px] font-[Inter] text-black/40">{r.id}</div>
            <div className="mt-5 mx-2 bg-white rounded-2xl p-3 ring-1 ring-black/5 text-start text-[12px] leading-relaxed">
              <div className="font-bold mb-1">{w('خطوة أخيرة', 'One last step', 'آخری مرحلہ')}</div>
              {w('أضف الموقع لشاشة جوالك، واسمح بالإشعارات حتى تصلك الطلبات فوراً.', 'Add the site to your home screen and allow notifications so requests reach you instantly.', 'سائٹ کو ہوم اسکرین پر شامل کریں اور اطلاعات کی اجازت دیں۔')}
            </div>
          </div>
        ) : r.step === 0 ? (
          <>
            <In k="name" label={w('اسم المنشأة التجاري', 'Trade name', 'تجارتی نام')} err={w('مطلوب', 'Required', 'ضروری')} />
            <In k="owner" label={w('اسم المالك أو المسؤول', 'Owner / manager name', 'مالک کا نام')} err={w('مطلوب', 'Required', 'ضروری')} />
            <In k="cr" label={w('رقم السجل التجاري', 'Commercial registration no.', 'تجارتی رجسٹریشن نمبر')} dir="ltr" ph="123456"
              err={(e) => (e === 'taken' ? w('رقم السجل مسجّل لورشة أخرى', 'This CR is already registered', 'یہ نمبر پہلے سے رجسٹرڈ ہے') : w('أرقام فقط', 'Digits only', 'صرف ہندسے'))} />
            <div className="mt-3">
              <div className="text-[12px] font-bold mb-1">{w('صورة السجل التجاري', 'CR document', 'رجسٹریشن کی تصویر')}<span className="text-red-600"> *</span></div>
              <button onClick={() => wsRegSet({ crFile: !r.crFile })} className={`w-full rounded-xl p-3 flex items-center gap-3 text-start ${r.crFile ? 'bg-ok/5 ring-2 ring-ok/40' : E('crFile') ? 'bg-white ring-1 ring-red-300 border border-dashed' : 'bg-white border-2 border-dashed border-black/15'}`}>
                {r.crFile ? <FileText size={20} className="text-ok" /> : <Upload size={20} className="text-black/40" />}
                <div className="flex-1 text-[12.5px] font-semibold">{r.crFile ? 'CR-scan.pdf · 1.4 MB' : w('ارفع صورة أو PDF (حتى 10 ميغابايت)', 'Upload an image or PDF (up to 10 MB)', 'تصویر یا PDF (10MB تک)')}</div>
                {r.crFile && <Check size={16} className="text-ok" />}
              </button>
            </div>
            <In k="crExpiry" type="date" dir="ltr" label={w('تاريخ انتهاء السجل', 'CR expiry date', 'میعاد ختم ہونے کی تاریخ')} err={w('مطلوب', 'Required', 'ضروری')} />
          </>
        ) : r.step === 1 ? (
          <>
            <div className="mt-3 text-[12px] font-bold mb-1">{w('موقع الكراج', 'Garage location', 'گیراج کا مقام')}<span className="text-red-600"> *</span></div>
            <button onClick={wsRegLocate} className={`w-full h-11 rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 ${r.loc ? 'bg-ok/10 text-ok ring-1 ring-ok/30' : 'bg-ink text-white'}`}>
              {r.locating ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <LocateFixed size={16} />}
              {r.loc ? w('تم حفظ الموقع ✓', 'Location saved ✓', 'مقام محفوظ ✓') : w('استخدم موقعي الحالي', 'Use my current location', 'میرا موجودہ مقام')}
            </button>
            {r.loc && <div className="mt-1 text-[11px] text-black/45 font-[Inter]" dir="ltr">{r.loc.lat}, {r.loc.lng}{r.loc.demo ? ' (demo)' : ''}</div>}
            <div className="text-[11px] text-black/45 mt-1">{w('اضغط الزر وأنت داخل الكراج', 'Press it while you are inside the garage', 'گیراج کے اندر دبائیں')}</div>
            <div className="my-2 text-center text-[11px] text-black/40">{w('أو', 'or', 'یا')}</div>
            <In k="mapsUrl" opt label={w('رابط موقع الكراج من خرائط جوجل', 'Google Maps link to the garage', 'گوگل میپس لنک')} dir="ltr" ph="https://maps.app.goo.gl/…"
              err={w('الصق رابطاً من خرائط جوجل، أو استخدم موقعك الحالي', 'Paste a Google Maps link, or use your current location', 'گوگل میپس لنک یا موجودہ مقام')} />
            {E('loc') && !r.mapsUrl && <div className="mt-1 text-[11px] text-red-600 font-bold">{w('حدّد موقع الكراج بإحدى الطريقتين', 'Set the garage location with one of the two options', 'مقام مقرر کریں')}</div>}
            <div className="mt-3 text-[12px] font-bold">{w('العنوان الوطني', 'National address', 'قومی پتہ')} <span className="text-black/40 font-semibold">({w('اختياري', 'optional', 'اختیاری')})</span></div>
            <div className="mt-1 grid grid-cols-3 gap-1.5" dir="ltr">
              {[['zone', w('منطقة', 'Zone', 'زون')], ['street', w('شارع', 'Street', 'گلی')], ['building', w('مبنى', 'Building', 'عمارت')]].map(([k, l]) => (
                <input key={k} value={r[k]} onChange={(e) => wsRegSet({ [k]: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder={l} inputMode="numeric" className="h-10 rounded-xl bg-white ring-1 ring-black/10 outline-none px-2 text-[13px] text-center font-[Inter]" />
              ))}
            </div>
            <In k="phone" dir="ltr" label={w('رقم الاتصال', 'Contact number', 'رابطہ نمبر')} ph="+974 …" err={w('رقم غير صحيح', 'Invalid number', 'غلط نمبر')} />
            <In k="whatsapp" opt dir="ltr" label={w('الواتساب (إذا كان مختلفاً)', 'WhatsApp (if different)', 'واٹس ایپ (اگر مختلف ہو)')} ph="+974 …" />
            <In k="email" opt dir="ltr" type="email" label={w('البريد الإلكتروني', 'Email', 'ای میل')} err={w('صيغة البريد غير صحيحة', 'Invalid email', 'غلط ای میل')} />
            <In k="hours" label={w('ساعات الدوام', 'Working hours', 'اوقات کار')} hint={w('تظهر للعميل بعد دفع العربون', 'Shown to the customer after the deposit', 'ڈپازٹ کے بعد گاہک کو نظر آئیں گے')} />
            <In k="dayOff" label={w('أيام الإجازة', 'Days off', 'چھٹی کے دن')} />
          </>
        ) : r.step === 2 ? (
          <>
            <div className="mt-3 text-[12px] font-bold mb-1.5">{w('التخصصات', 'Specialties', 'مہارت')}<span className="text-red-600"> *</span> <span className="text-black/40 font-semibold">({w('واحد أو أكثر', 'one or more', 'ایک یا زیادہ')})</span></div>
            <div className={`grid grid-cols-3 gap-1.5 ${E('specialties') ? 'ring-1 ring-red-300 rounded-xl p-1' : ''}`}>
              {SPECIALTIES.map((sp) => {
                const on = r.specialties.includes(sp.id);
                return (
                  <button key={sp.id} onClick={() => toggleSpec(sp.id)} className={`h-10 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 ${on ? 'bg-maroon text-white' : 'bg-white ring-1 ring-black/10'}`}>
                    <span className={`w-4 h-4 rounded grid place-items-center ${on ? 'bg-white text-maroon' : 'ring-1 ring-black/25'}`}>{on && <Check size={11} strokeWidth={3} />}</span>{L3(sp)}
                  </button>
                );
              })}
            </div>
            {r.specialties.includes('general') && <div className="mt-1.5 text-[11px] text-black/50">{w('«عام» يشمل كل الماركات، والطلبات بماركة «أخرى»', '“General” covers every make, plus “Other” makes', '«عام» تمام برانڈز')}</div>}
            {r.specialties.filter((x) => x !== 'general').length > 0 && (
              <>
                <div className="mt-4 text-[12px] font-bold mb-1.5">{w('الماركات', 'Makes', 'برانڈز')}<span className="text-red-600"> *</span></div>
                <div className="relative"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-black/35" />
                  <input value={r.makeQuery} onChange={(e) => wsRegSet({ makeQuery: e.target.value })} placeholder={w('ابحث عن ماركة', 'Search makes', 'برانڈ تلاش کریں')} className="w-full h-10 rounded-xl bg-white ring-1 ring-black/10 outline-none ps-8 pe-3 text-[13px]" /></div>
                {r.specialties.filter((x) => x !== 'general').map((sp) => {
                  const list = shownMakes.filter((m) => m.origin === sp);
                  const all = MAKES.filter((m) => m.origin === sp).map((m) => m.id);
                  const allOn = all.every((id) => r.makes.includes(id));
                  return (
                    <div key={sp} className="mt-2.5 bg-white rounded-2xl ring-1 ring-black/5 p-2.5">
                      <div className="flex items-center justify-between mb-1.5"><span className="text-[12px] font-bold">{L3(SPECIALTIES.find((x) => x.id === sp))}</span>
                        <button onClick={() => wsRegSet((x) => ({ makes: allOn ? x.makes.filter((m) => !all.includes(m)) : [...new Set([...x.makes, ...all])] }))} className="text-[11.5px] font-bold text-maroon">{allOn ? w('إلغاء الكل', 'Clear all', 'سب ہٹائیں') : w('تحديد الكل', 'Select all', 'سب منتخب کریں')}</button></div>
                      <div className="flex flex-wrap gap-1.5">
                        {list.map((m) => {
                          const on = r.makes.includes(m.id);
                          return <button key={m.id} onClick={() => wsRegSet((x) => ({ makes: on ? x.makes.filter((v) => v !== m.id) : [...x.makes, m.id] }))} className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold ${on ? 'bg-maroon-50 ring-2 ring-maroon text-maroon' : 'bg-[#F6F4F1] ring-1 ring-black/10'}`}>{w(m.ar, m.en, m.en)}</button>;
                        })}
                        {list.length === 0 && <span className="text-[11.5px] text-black/40">{w('لا نتائج', 'No results', 'کوئی نتیجہ نہیں')}</span>}
                      </div>
                    </div>
                  );
                })}
                {E('makes') && <div className="mt-1 text-[11px] text-red-600 font-bold">{w('اختر ماركة واحدة على الأقل', 'Pick at least one make', 'کم از کم ایک برانڈ')}</div>}
              </>
            )}
          </>
        ) : (
          <>
            <div className="mt-3 text-[12px] font-bold mb-1.5">{w('لغة شاشات الورشة', 'Workshop screen language', 'ورکشاپ اسکرین کی زبان')}<span className="text-red-600"> *</span></div>
            <div className="flex gap-1 bg-[#E9E7E3] rounded-xl p-1">
              {[['ar', 'العربية'], ['en', 'English'], ['ur', 'اردو']].map(([k, l]) => <button key={k} onClick={() => wsRegSet({ lang: k })} className={`flex-1 h-9 rounded-lg text-[13px] font-bold ${r.lang === k ? 'bg-white shadow-sm' : 'text-black/45'}`}>{l}</button>)}
            </div>
            <div className="mt-1 text-[11px] text-black/45">{w('تحدد لغة الشاشات فقط — رسائل الواتساب بالعربية وتحتها الإنجليزية', 'Sets the screen language only — WhatsApp messages are Arabic with English below', 'صرف اسکرین کی زبان')}</div>
            <div className="mt-3 text-[12px] font-bold mb-1">{w('صورة واجهة الورشة', 'Storefront photo', 'دکان کی تصویر')} <span className="text-black/40 font-semibold">({w('اختياري', 'optional', 'اختیاری')})</span></div>
            <button onClick={() => wsRegSet({ storefront: !r.storefront })} className={`w-full h-11 rounded-xl text-[12.5px] font-semibold flex items-center justify-center gap-2 ${r.storefront ? 'bg-ok/5 ring-1 ring-ok/30 text-ok' : 'bg-white border-2 border-dashed border-black/15 text-black/55'}`}>{r.storefront ? <><Check size={15} />storefront.jpg</> : <><Camera size={15} />{w('إضافة صورة', 'Add photo', 'تصویر شامل کریں')}</>}</button>
            <In k="loginPhone" dir="ltr" label={w('رقم الجوال لتسجيل الدخول', 'Mobile number for login', 'لاگ ان موبائل نمبر')} ph="+974 …"
              err={(e) => (e === 'taken' ? w('هذا الرقم مسجّل بدور آخر — استخدم رقماً غيره', 'This number is registered to another role', 'یہ نمبر کسی اور کردار سے رجسٹرڈ ہے') : w('رقم غير صحيح', 'Invalid number', 'غلط نمبر'))} />
            <In k="password" type="password" dir="ltr" label={w('كلمة المرور', 'Password', 'پاس ورڈ')} err={w('8 أحرف على الأقل', 'At least 8 characters', 'کم از کم 8 حروف')} />
            <div className={`mt-3 bg-white rounded-2xl p-3 ring-1 text-[12px] leading-relaxed ${E('agreement') ? 'ring-red-300' : 'ring-black/5'}`}>
              <div className="font-bold mb-1">{w('اتفاقية التعاون', 'Cooperation agreement', 'تعاون کا معاہدہ')}</div>
              <ul className="list-disc ps-4 text-black/60 space-y-0.5">
                <li>{w('العمولة يدفعها العميل للمنصة عربوناً، ولا تدفع الورشة شيئاً', 'The commission is paid by the customer as a deposit; the workshop pays nothing', 'کمیشن گاہک ڈپازٹ میں ادا کرتا ہے')}</li>
                <li>{w('تستلم الورشة الباقي نقداً من العميل في الكراج', 'The workshop collects the balance in cash at the garage', 'باقی رقم نقد وصول کریں')}</li>
                <li>{w('لا تطلب الورشة من العميل أكثر من الباقي المكتوب', 'Never ask the customer for more than the stated balance', 'لکھی ہوئی رقم سے زیادہ نہ مانگیں')}</li>
                <li>{w('شروط الإيقاف: تكرار الشكاوى أو الإلغاء أو طلب أكثر من الباقي', 'Suspension: repeated complaints, cancellations or overcharging', 'معطلی کی شرائط')}</li>
              </ul>
              <button onClick={() => wsRegSet({ agreement: !r.agreement })} className="mt-2 flex items-center gap-2 font-bold">
                <span className={`w-5 h-5 rounded-md grid place-items-center ring-2 ${r.agreement ? 'bg-maroon ring-maroon text-white' : 'ring-black/20'}`}>{r.agreement && <Check size={13} strokeWidth={3} />}</span>
                {w('أوافق على اتفاقية التعاون', 'I accept the cooperation agreement', 'میں معاہدہ قبول کرتا ہوں')}<span className="text-red-600">*</span>
              </button>
            </div>
          </>
        )}
      </div>
      <div className="absolute bottom-0 inset-x-0 px-4 pt-3 pb-7 bg-gradient-to-t from-[#F3F2F0] via-[#F3F2F0] to-transparent">
        {r.status
          ? <button onClick={closeWsReg} className="w-full h-12 rounded-2xl bg-ink text-white font-bold">{w('تم', 'Done', 'ٹھیک ہے')}</button>
          : <button onClick={wsRegNext} className="w-full h-12 rounded-2xl bg-maroon text-white font-bold">{r.step < 3 ? w('التالي', 'Next', 'اگلا') : w('إرسال التسجيل', 'Submit sign-up', 'رجسٹریشن بھیجیں')}</button>}
      </div>
    </motion.div>
  );
}
