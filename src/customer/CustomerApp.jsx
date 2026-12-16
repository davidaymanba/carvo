import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Bell, Search, Sparkles, Camera, Plus, X, Check, ShieldCheck, Lock, Timer, Star, Clock,
  MapPin, Phone as PhoneIcon, MessageCircle, Navigation, Share2, Home, ListOrdered, User, Car, Wrench, BadgeCheck,
  ArrowUpDown, Images, Info, RotateCcw, Receipt, ThumbsUp, CreditCard, ScanFace, AlertTriangle, FileText, Zap, EyeOff,
  MessageSquareWarning, Ban, TicketPercent,
} from 'lucide-react';
import {
  useStore, custGo, custTab, startWizard, pickMake, pickModel, pickYear, setQuery, pickPart, answer, setCustNotes,
  addPhoto, removePhoto, toggleRegCard, wizBack, wizNext, submitWizard, setSort, openOffer, setGallery, chooseOffer,
  payStart, payCancel, payConfirm, openReject, closeReject, pickReason, confirmReject, resendRequest, setRating,
  sendRating, REJECT_REASONS, dealAmounts, findOffer, selectedOffer, notify,
  openComplaint, closeComplaint, pickComplaintReason, setComplaintText, submitComplaint, COMPLAINT_REASONS,
  setPromoInput, applyPromo, removePromo, setCustField, submitRegistration, regValid, openCancelReq, closeCancelReq,
  cancelRequestFree, openCancelGo, closeCancelGo, custCancelBeforeGo, custCancelFrozen,
} from '../lib/store';
import {
  MAKES, MODELS, YEARS, PARTS, PART_GROUPS, QUESTIONS, searchParts, PART_TYPES, CONDITIONS, WORKSHOPS, PICKUP_CODE,
  OTP_CODE, CUSTOMER, CARVO_INFO, PROMO_CODES, commission, fmt, fmt2, tx,
} from '../lib/data';
import { StatusBar, PhoneToast, PartArt, Watermark, Confetti, Stars, useNow, hms, Logo, LogoMark } from '../ui/kit';

// ------------------------------------------------------------------
const useL = () => {
  const { lang } = useStore();
  return { lang, t: (ar, en) => (lang === 'ar' ? ar : en), L: (o) => tx(o, lang), rtl: lang === 'ar' };
};
const QAR = ({ v, big }) => {
  const { t } = useL();
  return <span className="whitespace-nowrap"><span className="font-[Inter] font-bold tabular-nums">{v}</span> <span className={big ? 'text-[0.55em] font-semibold' : 'text-[0.8em]'}>{t('ريال', 'QAR')}</span></span>;
};
const Back = ({ onClick }) => {
  const { rtl } = useL();
  return (
    <button onClick={onClick} className="w-9 h-9 rounded-full bg-white shadow-sm ring-1 ring-black/5 grid place-items-center active:scale-95 transition">
      {rtl ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
    </button>
  );
};
const Header = ({ title, sub, onBack, right }) => (
  <div className="px-4 pt-[52px] pb-3 flex items-center gap-3 bg-cream/90 backdrop-blur sticky top-0 z-20">
    {onBack && <Back onClick={onBack} />}
    <div className="flex-1 min-w-0">
      <div className="text-[17px] font-bold text-ink truncate">{title}</div>
      {sub && <div className="text-[12px] text-black/50 truncate">{sub}</div>}
    </div>
    {right}
  </div>
);
const Btn = ({ children, onClick, disabled, kind = 'primary', className = '' }) => {
  const k = {
    primary: 'bg-maroon text-white shadow-[0_10px_24px_-10px_rgba(138,21,56,.8)] hover:bg-maroon-600',
    dark: 'bg-ink text-white',
    ghost: 'bg-white text-ink ring-1 ring-black/10',
    danger: 'bg-white text-red-600 ring-1 ring-red-200',
  }[kind];
  return (
    <button onClick={onClick} disabled={disabled}
      className={`h-[50px] rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition active:scale-[.98] disabled:opacity-40 disabled:shadow-none ${k} ${className}`}>
      {children}
    </button>
  );
};
const Scroll = ({ children, className = '', innerRef }) => (
  <div ref={innerRef} className={`absolute inset-0 overflow-y-auto no-scrollbar ${className}`}>{children}</div>
);
const Footer = ({ children }) => (
  <div className="absolute bottom-0 inset-x-0 z-30 px-4 pt-3 pb-7 bg-gradient-to-t from-cream via-cream to-cream/0">{children}</div>
);

const screenAnim = (rtl) => ({
  initial: { x: rtl ? -40 : 40, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: rtl ? 40 : -40, opacity: 0 },
  transition: { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] },
});

// ------------------------------------------------------------------
export default function CustomerApp() {
  const s = useStore();
  const { lang, rtl } = useL();
  const screen = s.cust.screen;
  const Screen = { home: HomeScreen, wizard: Wizard, otp: OtpScreen, offers: OffersScreen, offer: OfferDetail, payment: Payment, reveal: Reveal, refund: Refund, cancelled: Cancelled, receipt: ReceiptScreen, mine: MyRequests, register: Register }[screen] || HomeScreen;
  const darkStatus = screen === 'home';
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="absolute inset-0 bg-cream text-ink text-[14px]">
      <StatusBar light={darkStatus} />
      <PhoneToast who="customer" lang={lang} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={screen} className="absolute inset-0" {...screenAnim(rtl)}>
          <Screen />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const screenFor = (status) => ({ confirmed: 'reveal', completed: 'receipt', refunded: 'refund', cancelled: 'cancelled', cancelled_free: 'home' }[status] || 'offers');

// ------------------------------------------------------------------
function TabBar({ active }) {
  const { t } = useL();
  const items = [
    { id: 'home', icon: Home, label: t('الرئيسية', 'Home') },
    { id: 'mine', icon: ListOrdered, label: t('طلباتي', 'My requests') },
    { id: 'me', icon: User, label: t('حسابي', 'Account') },
  ];
  return (
    <div className="absolute bottom-0 inset-x-0 z-30 h-[84px] pb-5 bg-white/90 backdrop-blur-xl border-t border-black/5 flex">
      {items.map((it) => (
        <button key={it.id} onClick={() => it.id !== 'me' && custTab(it.id)} className={`flex-1 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active === it.id ? 'text-maroon' : 'text-black/40'}`}>
          <it.icon size={22} strokeWidth={active === it.id ? 2.4 : 2} />
          {it.label}
        </button>
      ))}
    </div>
  );
}

function StatusPill({ status }) {
  const { t } = useL();
  const m = {
    pending: [t('بانتظار العروض', 'Awaiting offers'), 'bg-warn/15 text-[#A86C12]'],
    offers: [t('وصلت عروض', 'Offers in'), 'bg-blue-50 text-blue-700'],
    confirmed: [t('صفقة مؤكدة', 'Confirmed'), 'bg-maroon-50 text-maroon'],
    completed: [t('مكتملة', 'Completed'), 'bg-ok/10 text-ok'],
    refunded: [t('ملغاة · مستردة', 'Cancelled · refunded'), 'bg-black/5 text-black/60'],
    cancelled: [t('ملغاة · مستردة', 'Cancelled · refunded'), 'bg-black/5 text-black/60'],
    cancelled_free: [t('ملغى قبل الدفع', 'Cancelled before payment'), 'bg-black/5 text-black/60'],
  }[status] || ['', ''];
  return <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${m[1]}`}>{m[0]}</span>;
}

function HomeScreen() {
  const s = useStore();
  const { t, L } = useL();
  const req = s.request;
  const reqStatus = req?.status === 'pending' && s.offers.length ? 'offers' : req?.status;
  return (
    <>
      <Scroll className="pb-28">
        <div className="relative bg-gradient-to-br from-maroon via-[#741230] to-[#3D0A1B] text-white px-5 pt-[56px] pb-20 rounded-b-[36px] overflow-hidden">
          <div className="absolute -top-16 -end-20 w-64 h-64 rounded-full bg-white/5" />
          <div className="absolute top-24 -start-24 w-56 h-56 rounded-full bg-white/5" />
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2" dir="ltr"><LogoMark size={26} color="#fff" /><span className="font-[Inter] font-black tracking-[0.14em] text-[17px]">CARVO</span></div>
            <button className="w-10 h-10 rounded-full bg-white/10 grid place-items-center relative"><Bell size={18} /><span className="absolute top-2 end-2.5 w-2 h-2 rounded-full bg-warn" /></button>
          </div>
          <div className="relative mt-6 text-white/70 text-[13px]">{t(`أهلاً ${CUSTOMER.ar} 👋`, `Hi ${CUSTOMER.en} 👋`)}</div>
          <h1 className="relative mt-1 text-[25px] leading-[1.35] font-bold">{t('قطعتك من الورش المتخصصة… بضغطة زر', 'Your part from specialist workshops… in one tap')}</h1>
          <p className="relative mt-2 text-white/70 text-[13px] leading-relaxed">{t('الورش المتخصصة في ماركة سيارتك تتنافس على طلبك', 'Workshops specialised in your car’s make compete for your request')}</p>
        </div>
        <div className="px-4 -mt-12 relative">
          <motion.button whileTap={{ scale: 0.98 }} onClick={startWizard}
            className="w-full bg-white rounded-3xl p-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,.35)] flex items-center gap-4 text-start">
            <div className="w-14 h-14 rounded-2xl bg-maroon grid place-items-center text-white shadow-[0_10px_20px_-8px_rgba(138,21,56,.9)]"><Wrench size={26} /></div>
            <div className="flex-1">
              <div className="text-[17px] font-bold">{t('اطلب قطعة', 'Request a part')}</div>
              <div className="text-[12px] text-black/50">{t('عروض من الورش خلال دقائق', 'Offers from workshops within minutes')}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-maroon-50 text-maroon grid place-items-center">{t(<ChevronLeft size={18} />, <ChevronRight size={18} />)}</div>
          </motion.button>
        </div>

        {req && (
          <div className="px-4 mt-4">
            <button onClick={() => custGo(screenFor(req.status))}
              className="w-full bg-white rounded-2xl p-3.5 ring-1 ring-maroon/15 flex items-center gap-3 text-start">
              <div className="w-11 h-11 rounded-xl overflow-hidden"><PartArt kind="headlight" className="w-full h-full" /></div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold">{t('طلبك الحالي', 'Current request')} · <span className="font-[Inter]">{req.id}</span></div>
                <div className="text-[12px] text-black/50 truncate">{L(req.part)} · {L(req.car)}</div>
              </div>
              <StatusPill status={reqStatus} />
            </button>
          </div>
        )}

        <div className="px-4 mt-5 grid grid-cols-3 gap-2.5">
          {[
            [ShieldCheck, t('عربون مسترد 100%', '100% refundable deposit'), 'text-ok bg-ok/10'],
            [EyeOff, t('رقمك لا يظهر لأي ورشة قبل العربون', 'Your number stays hidden until the deposit'), 'text-maroon bg-maroon-50'],
            [Zap, t('عروض خلال دقائق', 'Offers in minutes'), 'text-[#A86C12] bg-warn/15'],
          ].map(([I, l, c], i) => (
            <div key={i} className="bg-white rounded-2xl p-3 ring-1 ring-black/5">
              <div className={`w-8 h-8 rounded-xl grid place-items-center ${c}`}><I size={16} /></div>
              <div className="mt-2 text-[11.5px] font-semibold leading-snug">{l}</div>
            </div>
          ))}
        </div>

        <div className="px-5 mt-6 mb-2 text-[15px] font-bold">{t('كيف يعمل CARVO؟', 'How CARVO works')}</div>
        <div className="px-4 space-y-2">
          {[
            [t('اطلب القطعة', 'Request the part'), t('اختر سيارتك والقطعة وأرفق صورة', 'Pick your car & part, add a photo')],
            [t('قارن العروض', 'Compare offers'), t('أسعار وصور وضمان من عدة ورش', 'Prices, photos & warranty from many yards')],
            [t('احجز بعربون صغير', 'Reserve with a small deposit'), t('وادفع الباقي نقداً بعد المعاينة', 'Pay the balance in cash after inspection')],
          ].map(([a, b], i) => (
            <div key={i} className="bg-white rounded-2xl p-3 flex items-center gap-3 ring-1 ring-black/5">
              <div className="w-8 h-8 rounded-full bg-ink text-white grid place-items-center font-[Inter] font-bold text-[13px]">{i + 1}</div>
              <div><div className="text-[13px] font-bold">{a}</div><div className="text-[12px] text-black/50">{b}</div></div>
            </div>
          ))}
        </div>
      </Scroll>
      <TabBar active="home" />
    </>
  );
}

// ------------------------------------------------------------------
function Wizard() {
  const s = useStore();
  const { t } = useL();
  const c = s.cust;
  const titles = [t('السيارة', 'Your car'), t('القطعة', 'The part'), t('التفاصيل', 'Details'), t('الصور', 'Photos')];
  const carOk = c.make && c.year && (c.make === 'other' ? c.makeOther.trim() && c.modelOther.trim() : c.model && (c.model !== 'other' || c.modelOther.trim()));
  const can = [carOk, c.part && (c.part !== 'other' || c.partOther.trim()), true, c.photos > 0][c.wiz];
  const Step = [CarStep, PartStep, DetailsStep, PhotosStep][c.wiz];
  return (
    <>
      <Scroll className="pb-32">
        <Header title={t('اطلب قطعة', 'Request a part')} sub={`${t('الخطوة', 'Step')} ${c.wiz + 1}/4 · ${titles[c.wiz]}`} onBack={wizBack} />
        <div className="px-4 flex gap-1.5 mb-3">
          {titles.map((_, i) => <div key={i} className="h-1.5 flex-1 rounded-full bg-black/10 overflow-hidden"><motion.div className="h-full bg-maroon" initial={false} animate={{ width: i <= c.wiz ? '100%' : '0%' }} /></div>)}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={c.wiz} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            <Step />
          </motion.div>
        </AnimatePresence>
      </Scroll>
      <Footer>
        {c.wiz < 3
          ? <Btn className="w-full" disabled={!can} onClick={wizNext}>{t('التالي', 'Next')}</Btn>
          : <Btn className="w-full" disabled={!can} onClick={submitWizard}><Zap size={18} />{t('إرسال الطلب للورش', 'Send to workshops')}</Btn>}
      </Footer>
    </>
  );
}

const OLD_YEARS = Array.from({ length: 22 }, (_, i) => YEARS[YEARS.length - 1] - 1 - i);
const TextIn = ({ value, onChange, placeholder, dir, type = 'text', invalid, inputMode }) => (
  <input type={type} dir={dir} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
    className={`w-full h-11 rounded-xl bg-white ring-1 outline-none px-3 text-[13.5px] ${invalid ? 'ring-red-300' : 'ring-black/10 focus:ring-2 focus:ring-maroon'}`} />
);
const SectionTitle = ({ children }) => <div className="px-5 mt-4 mb-2 text-[13px] font-bold text-black/60">{children}</div>;
const Chip = ({ active, children, onClick, className = '' }) => (
  <motion.button whileTap={{ scale: 0.95 }} onClick={onClick}
    className={`h-10 px-3 rounded-xl text-[13px] font-semibold transition-all ${active ? 'bg-maroon text-white shadow-[0_8px_16px_-8px_rgba(138,21,56,.9)]' : 'bg-white ring-1 ring-black/10 text-ink'} ${className}`}>
    {children}
  </motion.button>
);

function CarStep() {
  const s = useStore();
  const { L, t } = useL();
  const c = s.cust;
  const models = MODELS[c.make] || MODELS.default;
  const endRef = useRef(null);
  useEffect(() => { if (c.make) setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 120); }, [c.make, c.model]);
  return (
    <div>
      <SectionTitle>{t('الشركة المصنّعة', 'Make')}</SectionTitle>
      <div className="px-4 grid grid-cols-4 gap-2">
        {MAKES.map((m) => (
          <motion.button key={m.id} whileTap={{ scale: 0.95 }} onClick={() => pickMake(m.id)}
            className={`rounded-2xl py-2.5 flex flex-col items-center gap-1.5 transition ${c.make === m.id ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/5'}`}>
            <div className="w-9 h-9 rounded-full grid place-items-center text-white font-[Inter] font-extrabold text-[11px]" style={{ background: m.color }}>{m.mono}</div>
            <span className="text-[11px] font-semibold">{L(m)}</span>
          </motion.button>
        ))}
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => pickMake('other')}
          className={`rounded-2xl py-2.5 flex flex-col items-center gap-1.5 transition ${c.make === 'other' ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/5 border border-dashed border-black/15'}`}>
          <div className="w-9 h-9 rounded-full grid place-items-center bg-black/5 text-black/50"><Plus size={16} /></div>
          <span className="text-[11px] font-semibold">{t('أخرى', 'Other')}</span>
        </motion.button>
      </div>
      {c.make === 'other' && (
        <div className="px-4 mt-2">
          <TextIn value={c.makeOther} onChange={(v) => setCustField({ makeOther: v })} placeholder={t('اكتب اسم الماركة', 'Type the make')} />
          <div className="mt-1 text-[11px] text-black/45">{t('يصل طلبك للورش ذات التخصص «عام»', 'Your request goes to “General” workshops')}</div>
        </div>
      )}
      <AnimatePresence>
        {c.make && (
          <motion.div key="models" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <SectionTitle>{t('الموديل', 'Model')}</SectionTitle>
            {c.make !== 'other' && (
              <div className="px-4 grid grid-cols-3 gap-2">
                {models.map((m) => <Chip key={m.id} active={c.model === m.id} onClick={() => pickModel(m.id)}>{L(m)}</Chip>)}
                <Chip active={c.model === 'other'} onClick={() => pickModel('other')}>{t('أخرى', 'Other')}</Chip>
              </div>
            )}
            {(c.make === 'other' || c.model === 'other') && (
              <div className="px-4 mt-2"><TextIn value={c.modelOther} onChange={(v) => setCustField({ modelOther: v })} placeholder={t('اكتب اسم الموديل', 'Type the model')} /></div>
            )}
          </motion.div>
        )}
        {(c.model || c.make === 'other') && (
          <motion.div key="years" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <SectionTitle>{t('سنة الصنع', 'Year')}</SectionTitle>
            <div className="px-4 grid grid-cols-5 gap-2">
              {YEARS.map((y) => <Chip key={y} active={c.year === y} onClick={() => pickYear(y)} className="font-[Inter] px-0">{y}</Chip>)}
              <Chip active={c.oldYears || (c.year && c.year < YEARS[YEARS.length - 1])} onClick={() => setCustField({ oldYears: !c.oldYears })} className="px-0 text-[11px] col-span-2">{t(`أقدم من ${YEARS[YEARS.length - 1]}`, `Before ${YEARS[YEARS.length - 1]}`)}</Chip>
            </div>
            {(c.oldYears || (c.year && c.year < YEARS[YEARS.length - 1])) && (
              <div className="px-4 mt-2 grid grid-cols-5 gap-2">
                {OLD_YEARS.map((y) => <Chip key={y} active={c.year === y} onClick={() => pickYear(y)} className="font-[Inter] px-0">{y}</Chip>)}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div ref={endRef} className="h-2" />
    </div>
  );
}

function PartStep() {
  const s = useStore();
  const { L, t } = useL();
  const c = s.cust;
  const results = useMemo(() => searchParts(c.query), [c.query]);
  const slang = results.find((r) => r.via);
  const sel = PARTS.find((p) => p.id === c.part);
  return (
    <div className="px-4">
      <div className="mt-2 relative">
        <Search size={18} className="absolute top-1/2 -translate-y-1/2 start-3.5 text-black/40" />
        <input value={c.query} onChange={(e) => setQuery(e.target.value)} placeholder={t('اكتب اسم القطعة… مثل: بمبر، شمعة، رديتر', 'Type the part… e.g. bumper, headlight')}
          className="w-full h-12 rounded-2xl bg-white ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none ps-10 pe-3 text-[14px]" />
      </div>
      <AnimatePresence>
        {slang && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-2 flex items-center gap-2 text-[12px] bg-gradient-to-l from-maroon-50 to-white rounded-xl px-3 py-2 ring-1 ring-maroon/15 text-maroon">
            <Sparkles size={14} />
            <span>{t('فهمنا قصدك:', 'We understood:')} «<b>{slang.via}</b>» = <b>{L(slang.part)}</b></span>
          </motion.div>
        )}
      </AnimatePresence>
      {c.query ? (
        <div className="mt-3 space-y-2">
          {results.length === 0 && <div className="text-center text-black/40 text-[13px] py-6">{t('لا نتائج — جرّب اسماً آخر', 'No results — try another name')}</div>}
          {results.map(({ part }) => (
            <motion.button layout key={part.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} onClick={() => pickPart(part.id)}
              className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-start transition ${c.part === part.id ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/5'}`}>
              <div className="w-12 h-12 rounded-xl overflow-hidden"><PartArt kind={part.art} className="w-full h-full" /></div>
              <div className="flex-1"><div className="font-bold text-[14px]">{L(part)}</div><div className="text-[11.5px] text-black/45">{L(PART_GROUPS[part.group])}</div></div>
              {c.part === part.id && <div className="w-6 h-6 rounded-full bg-maroon text-white grid place-items-center"><Check size={14} /></div>}
            </motion.button>
          ))}
        </div>
      ) : (
        <>
          {Object.entries(PART_GROUPS).map(([g, gl]) => (
            <div key={g}>
              <div className="mt-4 mb-2 text-[13px] font-bold text-black/60">{L(gl)}</div>
              <div className="flex flex-wrap gap-2">
                {PARTS.filter((p) => p.group === g).map((p) => <Chip key={p.id} active={c.part === p.id} onClick={() => pickPart(p.id)}>{L(p)}</Chip>)}
              </div>
            </div>
          ))}
        </>
      )}
      <button onClick={() => pickPart('other')} className={`mt-4 w-full p-3 rounded-2xl text-start flex items-center gap-3 transition ${c.part === 'other' ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/5 border border-dashed border-black/15'}`}>
        <div className="w-9 h-9 rounded-xl bg-black/5 grid place-items-center text-black/50"><Plus size={16} /></div>
        <div className="flex-1"><div className="font-bold text-[13.5px]">{t('لم تجد القطعة؟ اختر «أخرى»', 'Can’t find it? Choose “Other”')}</div><div className="text-[11.5px] text-black/45">{t('اكتب اسم القطعة بنفسك', 'Type the part name yourself')}</div></div>
      </button>
      {c.part === 'other' && <div className="mt-2"><TextIn value={c.partOther} onChange={(v) => setCustField({ partOther: v })} placeholder={t('اكتب اسم القطعة', 'Type the part name')} /></div>}
      {sel && c.query && null}
    </div>
  );
}

function DetailsStep() {
  const s = useStore();
  const { L, t } = useL();
  const c = s.cust;
  const part = c.part === 'other' ? { ar: c.partOther, en: c.partOther, art: 'gear' } : PARTS.find((p) => p.id === c.part);
  const qs = QUESTIONS[part?.group] || [];
  return (
    <div className="px-4">
      <div className="mt-1 bg-white rounded-2xl p-3 flex items-center gap-3 ring-1 ring-black/5">
        <div className="w-12 h-12 rounded-xl overflow-hidden"><PartArt kind={part?.art} className="w-full h-full" /></div>
        <div><div className="font-bold">{L(part)}</div><div className="text-[12px] text-black/50">{qs.length ? t('أسئلة مخصّصة لهذه القطعة', 'Questions tailored to this part') : t('قطعة عامة — بدون أسئلة إضافية', 'General part — no extra questions')}</div></div>
      </div>
      {qs.map((q) => (
        <div key={q.id}>
          <div className="mt-4 mb-2 text-[13px] font-bold">{L(q)}</div>
          <div className="flex flex-wrap gap-2">
            {q.opts.map((o) => (
              <Chip key={o.id} active={c.answers[q.id] === o.id} onClick={() => answer(q.id, o.id)} className={o.id === 'idk' && c.answers[q.id] !== o.id ? 'text-black/50 ring-dashed' : ''}>
                {L(o)}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-4 mb-2 text-[13px] font-bold">{t('ملاحظات للورش (اختياري)', 'Notes for workshops (optional)')}</div>
      <textarea value={c.notes} onChange={(e) => setCustNotes(e.target.value)} rows={3}
        placeholder={t('مثال: أحتاجها قبل الخميس', 'e.g. need it before Thursday')}
        className={`w-full rounded-2xl bg-white ring-1 outline-none p-3 text-[13px] resize-none ${c.notesFlag ? 'ring-red-300 focus:ring-red-400' : 'ring-black/10 focus:ring-maroon'}`} />
      <AnimatePresence>
        {c.notesFlag && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 flex items-center gap-1.5 text-[12px] text-red-600 font-semibold">
            <AlertTriangle size={14} />{t('يُمنع مشاركة أرقام التواصل', 'Sharing contact details is not allowed')}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PhotosStep() {
  const s = useStore();
  const { t } = useL();
  const c = s.cust;
  const part = PARTS.find((p) => p.id === c.part);
  return (
    <div className="px-4">
      <div className="mt-1 text-[13px] font-bold">{t('صور القطعة المتضررة', 'Photos of the damaged part')}</div>
      <div className="text-[12px] text-black/50 mb-2">{t('تساعد الورش على تقديم عرض دقيق', 'Helps workshops quote accurately')}</div>
      <div className="grid grid-cols-3 gap-2">
        <AnimatePresence>
          {Array.from({ length: c.photos }).map((_, i) => (
            <motion.div key={i} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              className="relative aspect-square rounded-2xl overflow-hidden ring-1 ring-black/5">
              <PartArt kind={part?.art} variant={i} broken className="w-full h-full" />
              <button onClick={removePhoto} className="absolute top-1.5 end-1.5 w-6 h-6 rounded-full bg-black/50 text-white grid place-items-center"><X size={13} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
        {c.photos < 4 && (
          <button onClick={addPhoto} className="aspect-square rounded-2xl border-2 border-dashed border-maroon/30 bg-maroon-50/50 text-maroon flex flex-col items-center justify-center gap-1 text-[11px] font-semibold">
            <Camera size={22} />{t('إضافة صورة', 'Add photo')}
          </button>
        )}
      </div>
      <div className="mt-5 text-[13px] font-bold">{t('صورة الاستمارة (رخصة السيارة)', 'Registration card photo')}</div>
      <div className="text-[12px] text-black/50 mb-2">{t('تساعد الورشة على مطابقة القطعة لسيارتك', 'Helps the workshop match the part to your car')}</div>
      <motion.button onClick={toggleRegCard} layout
        className={`w-full rounded-2xl p-3 flex items-center gap-3 text-start transition ${c.regCard ? 'bg-ok/5 ring-2 ring-ok/40' : 'bg-white border-2 border-dashed border-black/15'}`}>
        <div className={`w-20 h-13 rounded-lg grid place-items-center overflow-hidden relative ${c.regCard ? 'bg-gradient-to-br from-[#F1E3C8] to-[#D9C29A]' : 'bg-black/5'}`} style={{ height: 52 }}>
          {c.regCard ? (
            <div className="absolute inset-1.5 space-y-1">
              <div className="h-1.5 w-8 rounded bg-maroon/60" />
              <div className="h-1 w-14 rounded bg-black/25" /><div className="h-1 w-10 rounded bg-black/25" /><div className="h-1 w-12 rounded bg-black/25" />
            </div>
          ) : <FileText size={22} className="text-black/40" />}
        </div>
        <div className="flex-1">
          <div className="font-bold text-[13px]">{c.regCard ? t('تم رفع الاستمارة', 'Registration uploaded') : t('ارفع صورة الاستمارة', 'Upload registration')}</div>
          <div className="text-[11.5px] text-black/50">{c.regCard ? t('صورة الاستمارة مرفقة للورش', 'Registration photo attached for workshops') : t('اختياري · يرفع دقة العروض', 'Optional · improves accuracy')}</div>
        </div>
        {c.regCard && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-7 h-7 rounded-full bg-ok text-white grid place-items-center"><Check size={16} /></motion.div>}
      </motion.button>
    </div>
  );
}

// ------------------------------------------------------------------
function OtpScreen() {
  const s = useStore();
  const { t } = useL();
  const c = s.cust;
  return (
    <div className="absolute inset-0">
      <Header onBack={() => custGo('wizard')} title="" />
      <div className="px-6 pt-4 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#25D366] text-white grid place-items-center shadow-[0_14px_30px_-10px_rgba(37,211,102,.8)]"><MessageCircle size={32} /></div>
        <div className="mt-5 text-[20px] font-bold">{t('تأكيد رقم الجوال', 'Verify your number')}</div>
        <div className="mt-1.5 text-[13px] text-black/55 leading-relaxed">{t('أرسلنا رمزاً من 4 أرقام عبر واتساب إلى', 'We sent a 4-digit code via WhatsApp to')}<br /><span dir="ltr" className="font-[Inter] font-semibold text-ink">{CUSTOMER.phone}</span></div>
        <div className="mt-7 flex gap-3" dir="ltr">
          {[0, 1, 2, 3].map((i) => {
            const d = c.otp[i];
            return (
              <motion.div key={i} animate={d ? { scale: [1, 1.12, 1] } : {}} transition={{ duration: 0.25 }}
                className={`w-14 h-16 rounded-2xl grid place-items-center text-[26px] font-[Inter] font-bold transition ${c.otpVerified ? 'bg-ok/10 ring-2 ring-ok text-ok' : d ? 'bg-white ring-2 ring-maroon' : 'bg-white ring-1 ring-black/10'}`}>
                {d || ''}
              </motion.div>
            );
          })}
        </div>
        <div className="h-16 mt-6">
          <AnimatePresence mode="wait">
            {c.otpVerified ? (
              <motion.div key="ok" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 text-ok font-bold text-[15px]"><BadgeCheck size={20} />{t('تم التحقق ✓', 'Verified ✓')}</div>
                <div className="text-[12px] text-black/45 flex items-center gap-2"><span className="w-3 h-3 border-2 border-maroon/30 border-t-maroon rounded-full animate-spin" />{t('جارٍ إرسال طلبك للورش المتخصصة…', 'Sending your request to specialist workshops…')}</div>
              </motion.div>
            ) : (
              <motion.div key="wait" exit={{ opacity: 0 }} className="text-[12px] text-black/45">{t('يُعبّأ الرمز تلقائياً…', 'Code auto-fills…')}</motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="absolute bottom-10 inset-x-0 text-center text-[11.5px] text-black/40 px-8">{t('رقمك لا يظهر لأي ورشة قبل دفع العربون', 'Your number is not shown to any workshop before you pay the deposit')}</div>
    </div>
  );
}

// ------------------------------------------------------------------
function RequestSummary() {
  const s = useStore();
  const { L, t } = useL();
  const r = s.request;
  if (!r) return null;
  const side = r.answers?.side;
  return (
    <div className="mx-4 bg-ink text-white rounded-2xl p-3.5 flex items-center gap-3 relative overflow-hidden">
      <div className="absolute -end-6 -top-6 w-24 h-24 rounded-full bg-maroon/40 blur-2xl" />
      <div className="w-12 h-12 rounded-xl overflow-hidden ring-1 ring-white/10"><PartArt kind="headlight" broken className="w-full h-full" /></div>
      <div className="flex-1 min-w-0 relative">
        <div className="text-[11px] text-white/50 font-[Inter] tracking-wider">{r.id}</div>
        <div className="font-bold text-[14px] truncate">{L(r.part)}{side && side !== 'idk' ? ` · ${side === 'right' ? t('يمين', 'Right') : t('يسار', 'Left')}` : ''}</div>
        <div className="text-[12px] text-white/60 truncate">{L(r.car)}</div>
      </div>
    </div>
  );
}

function OffersScreen() {
  const s = useStore();
  const { t } = useL();
  const sort = s.cust.sort;
  const list = useMemo(() => {
    const l = [...s.offers];
    if (sort === 'cheapest') l.sort((a, b) => a.price - b.price);
    else if (sort === 'rating') l.sort((a, b) => b.rating - a.rating);
    else l.sort((a, b) => b.arrivedAt - a.arrivedAt);
    return l;
  }, [s.offers, sort]);
  const cheapest = s.offers.length ? Math.min(...s.offers.map((o) => o.price)) : null;
  const make = MAKES.find((m) => m.id === s.cust.make);
  return (
    <>
    <Scroll className="pb-10">
      <Header title={t('عروض طلبك', 'Your offers')} sub={t(`${s.offers.length} عروض · تصل المزيد`, `${s.offers.length} offers · more coming`)} onBack={() => custGo('home')}
        right={<span className="flex items-center gap-1.5 text-[11px] font-bold text-ok bg-ok/10 px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />{t('مباشر', 'Live')}</span>} />
      <RequestSummary />
      <div className="px-4 mt-3 flex gap-2">
        {[['newest', t('الأحدث', 'Newest')], ['cheapest', t('الأرخص', 'Cheapest')], ['rating', t('الأعلى تقييماً', 'Top rated')]].map(([id, l]) => (
          <button key={id} onClick={() => setSort(id)} className={`h-8 px-3 rounded-full text-[12px] font-bold flex items-center gap-1 transition ${sort === id ? 'bg-ink text-white' : 'bg-white ring-1 ring-black/10 text-black/60'}`}>
            {sort === id && <ArrowUpDown size={12} />}{l}
          </button>
        ))}
      </div>
      <div className="px-4 mt-3 space-y-3">
        <AnimatePresence>
          {list.map((o) => <OfferCard key={o.id} o={o} cheapest={o.price === cheapest && s.offers.length > 1} />)}
        </AnimatePresence>
        <div className="flex items-center gap-3 bg-white/60 rounded-2xl p-3 ring-1 ring-black/5">
          <div className="relative w-10 h-10 radar text-maroon/60"><span /><span /><span /><div className="absolute inset-3 rounded-full bg-maroon" /></div>
          <div className="text-[12px] text-black/55">{s.cust.make === 'other' ? t('تم إرسال طلبك لكل الورش ذات التخصص «عام» — العروض تصل تباعاً', 'Your request was sent to every “General” workshop — offers keep coming') : t(`تم إرسال طلبك لكل ورش ${make?.ar || ''} المتخصصة — العروض تصل تباعاً`, `Your request was sent to every ${make?.en || ''} specialist workshop — offers keep coming`)}</div>
        </div>
        {s.request?.status === 'pending' && (
          <button onClick={openCancelReq} className="w-full text-[12px] font-semibold text-black/45 underline underline-offset-4 py-2">{t('إلغاء الطلب', 'Cancel request')}</button>
        )}
      </div>
    </Scroll>
    <ConfirmSheet open={s.cust.cancelReqOpen} onClose={closeCancelReq} onConfirm={cancelRequestFree}
      title={t(`إلغاء الطلب ${s.request?.id || ''}؟`, `Cancel request ${s.request?.id || ''}?`)}
      warn={t('الإلغاء مجاني قبل دفع العربون. ستتوقف العروض على هذا الطلب، ويمكنك إنشاء طلب جديد في أي وقت.', 'Cancelling is free before you pay a deposit. Offers on this request stop, and you can create a new request any time.')} />
    </>
  );
}

function OfferCard({ o, cheapest }) {
  const { t, L } = useL();
  const now = useNow();
  return (
    <motion.button layout initial={{ opacity: 0, y: -30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }} onClick={() => openOffer(o.id)}
      className={`w-full text-start bg-white rounded-3xl p-3 ring-1 shadow-[0_10px_30px_-18px_rgba(0,0,0,.4)] ${cheapest ? 'ring-ok/40' : 'ring-black/5'}`}>
      <div className="flex gap-3">
        <div className="relative w-[84px] h-[84px] rounded-2xl overflow-hidden shrink-0">
          <PartArt kind="headlight" variant={o.n} className="w-full h-full" />
          <Watermark id={o.id} />
          <div className="absolute bottom-1 end-1 bg-black/55 text-white text-[10px] rounded-md px-1.5 py-0.5 flex items-center gap-1"><Images size={10} />{o.photos || 3}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] font-bold text-black/50">{t('عرض', 'Offer')} {o.n} · <span className="font-[Inter]">{o.id}</span></div>
              <div className="flex items-center gap-1 mt-0.5"><Stars value={o.rating} size={11} /><span className="text-[11px] font-[Inter] text-black/50">{o.rating} ({o.reviews})</span></div>
            </div>
            <div className="text-end">
              <div className="text-[22px] leading-none text-ink"><QAR v={o.price} big /></div>
              {cheapest && <div className="mt-1 inline-block text-[10px] font-bold text-ok bg-ok/10 rounded-full px-2 py-0.5">{t('الأرخص', 'Cheapest')}</div>}
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="text-[10.5px] font-semibold bg-maroon-50 text-maroon rounded-md px-1.5 py-0.5">{L(PART_TYPES[o.type])}</span>
            <span className="text-[10.5px] font-semibold bg-black/5 rounded-md px-1.5 py-0.5">{t('الحالة', 'Cond.')}: {L(CONDITIONS[o.condition])}</span>
            <span className="text-[10.5px] font-semibold bg-ok/10 text-ok rounded-md px-1.5 py-0.5">{o.warranty ? t(`ضمان ${o.warranty} يوم`, `${o.warranty}-day warranty`) : t('بدون ضمان', 'No warranty')}</span>
          </div>
        </div>
      </div>
      <div className="mt-2.5 pt-2.5 border-t border-dashed border-black/10 flex items-center justify-between text-[11.5px]">
        <span className="flex items-center gap-1 text-black/55"><Timer size={13} />{t('صالح لمدة', 'Valid for')} <span className="font-[Inter] font-semibold tabular-nums text-ink" dir="ltr">{hms(o.expiresAt - now)}</span></span>
        <span className="flex items-center gap-1 text-black/45"><Lock size={12} />{t('الورشة مخفية', 'Workshop hidden')}</span>
      </div>
    </motion.button>
  );
}

// ------------------------------------------------------------------
function OfferDetail() {
  const s = useStore();
  const { t, L } = useL();
  const o = findOffer(s, s.cust.detailId);
  const now = useNow();
  if (!o) return null;
  const deposit = commission(o.price, s.tiers);
  const gi = s.cust.gallery;
  const labels = [t('أمامي', 'Front'), t('جانبي', 'Side'), t('الخلف', 'Back')];
  return (
    <>
      <Scroll className="pb-36">
        <div className="relative h-[300px] bg-black">
          <AnimatePresence mode="wait">
            <motion.div key={gi} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
              <PartArt kind="headlight" variant={gi + o.n} className="w-full h-full" />
            </motion.div>
          </AnimatePresence>
          <Watermark id={o.id} dense />
          <div className="absolute top-[52px] inset-x-4 flex justify-between"><Back onClick={() => custGo('offers')} /><span className="h-8 px-3 rounded-full bg-black/45 backdrop-blur text-white text-[12px] font-semibold grid place-items-center">{gi + 1}/3 · {labels[gi]}</span></div>
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <button key={i} onClick={() => setGallery(i)} className={`w-14 h-11 rounded-lg overflow-hidden ring-2 transition ${gi === i ? 'ring-white' : 'ring-white/20 opacity-70'}`}><PartArt kind="headlight" variant={i + o.n} className="w-full h-full" /></button>
            ))}
          </div>
        </div>
        <div className="px-4 -mt-5 relative">
          <div className="bg-white rounded-3xl p-4 shadow-[0_14px_40px_-20px_rgba(0,0,0,.4)]">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[12px] font-bold text-black/45">{t('عرض', 'Offer')} {o.n} · <span className="font-[Inter]">{o.id}</span></div>
                <div className="text-[18px] font-bold mt-0.5">{t('مصباح أمامي يمين', 'Front-right headlight')}</div>
                <div className="flex items-center gap-1 mt-1"><Stars value={o.rating} /><span className="text-[11.5px] font-[Inter] text-black/50">{o.rating} · {o.reviews} {t('تقييم', 'reviews')}</span></div>
              </div>
              <div className="text-[28px] leading-none text-maroon"><QAR v={o.price} big /></div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[12px] bg-warn/10 text-[#9A6410] rounded-xl px-3 py-2">
              <Timer size={14} />{t('العرض صالح لمدة', 'Offer valid for')} <b className="font-[Inter] tabular-nums" dir="ltr">{hms(o.expiresAt - now)}</b>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[[t('النوع', 'Type'), L(PART_TYPES[o.type])], [t('الحالة', 'Condition'), L(CONDITIONS[o.condition])], [t('الضمان', 'Warranty'), o.warranty ? t(`${o.warranty} يوم`, `${o.warranty} days`) : t('لا يوجد', 'None')]].map(([a, b], i) => (
              <div key={i} className="bg-white rounded-2xl p-2.5 ring-1 ring-black/5"><div className="text-[11px] text-black/45">{a}</div><div className="text-[12.5px] font-bold mt-0.5 leading-snug">{b}</div></div>
            ))}
          </div>
          <div className="mt-3 bg-white rounded-2xl p-3 ring-1 ring-black/5">
            <div className="text-[11px] text-black/45 mb-1">{t('ملاحظة الورشة', 'Workshop note')}</div>
            <div className="text-[13px]">{L(o.note)}</div>
          </div>
          <div className="mt-3 relative rounded-2xl overflow-hidden ring-1 ring-black/5 bg-white p-3">
            <div className="blur-[6px] select-none">
              <div className="font-bold">ورشة ••••• لقطع الغيار</div>
              <div className="text-[12px] text-black/50">المنطقة الصناعية، شارع ••</div>
            </div>
            <div className="absolute inset-0 grid place-items-center bg-white/40">
              <div className="flex items-center gap-2 text-[12.5px] font-bold text-ink bg-white rounded-full px-3 py-1.5 shadow ring-1 ring-black/5"><Lock size={14} className="text-maroon" />{t('تظهر هوية الورشة بعد دفع العربون', 'Workshop revealed after deposit')}</div>
            </div>
          </div>
        </div>
      </Scroll>
      <Footer>
        <div className="flex items-center justify-between text-[12px] mb-2 px-1">
          <span className="text-black/55">{t('عربون الحجز الآن', 'Deposit now')}</span>
          <span className="font-bold text-maroon"><QAR v={fmt2(deposit)} /></span>
        </div>
        <Btn className="w-full" onClick={() => chooseOffer(o.id)}>{t('اختر هذا العرض واحجز', 'Choose & reserve')}</Btn>
      </Footer>
    </>
  );
}

// ------------------------------------------------------------------
function Payment() {
  const s = useStore();
  const { t, L } = useL();
  const o = selectedOffer(s);
  if (!o) return null;
  const { price, commission: com, discount, deposit, rest } = dealAmounts(s, o);
  const c = s.cust;
  const promo = c.promo && PROMO_CODES[c.promo];
  return (
    <>
      <Scroll className="pb-36">
        <Header title={t('دفع العربون', 'Pay deposit')} sub={`${s.request?.id} · ${t('عرض', 'Offer')} ${o.n}`} onBack={() => custGo('offer')} />
        <div className="px-4 space-y-3">
          <div className="bg-white rounded-3xl p-4 ring-1 ring-black/5">
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 rounded-xl overflow-hidden"><PartArt kind="headlight" variant={o.n} className="w-full h-full" /><Watermark id={o.id} /></div>
              <div className="flex-1"><div className="font-bold">{t('مصباح أمامي يمين', 'Front-right headlight')}</div><div className="text-[12px] text-black/50">{L(PART_TYPES[o.type])} · {L(CONDITIONS[o.condition])}</div></div>
            </div>
            <div className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between"><span className="text-black/55">{t('سعر القطعة', 'Part price')}</span><QAR v={fmt2(price)} /></div>
              {discount > 0 ? (
                <>
                  <div className="flex justify-between"><span className="text-black/55">{t('عربون الحجز', 'Deposit')}</span><span className="line-through text-black/40"><QAR v={fmt2(com)} /></span></div>
                  <div className="flex justify-between text-ok font-semibold"><span>{t('خصم', 'Discount')} (<span className="font-[Inter]">{c.promo}</span>)</span><span dir="ltr">− <QAR v={fmt2(discount)} /></span></div>
                  <div className="flex justify-between text-maroon font-semibold"><span>{t('العربون بعد الخصم (الآن)', 'Deposit after discount (now)')}</span><QAR v={fmt2(deposit)} /></div>
                </>
              ) : (
                <div className="flex justify-between text-maroon font-semibold"><span>{t('عربون الحجز (الآن)', 'Deposit (now)')}</span><QAR v={fmt2(deposit)} /></div>
              )}
              <div className="flex justify-between"><span className="text-black/55">{t('الباقي نقداً للورشة', 'Balance — cash at workshop')}</span><QAR v={fmt2(rest)} /></div>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-3 ring-1 ring-black/5">
            <div className="flex items-center gap-2 text-[13px] font-bold"><TicketPercent size={16} className="text-maroon" />{t('كود الخصم', 'Discount code')}</div>
            {promo ? (
              <div className="mt-2 flex items-center gap-2 bg-ok/5 ring-1 ring-ok/25 rounded-xl px-3 h-11">
                <Check size={16} className="text-ok shrink-0" />
                <div className="flex-1 min-w-0 text-[12.5px]"><span className="font-[Inter] font-bold">{c.promo}</span> · <span className="text-ok font-semibold">{L(promo)}</span></div>
                <button onClick={removePromo} className="text-[12px] font-bold text-black/45 underline underline-offset-4">{t('إزالة', 'Remove')}</button>
              </div>
            ) : (
              <>
                <div className="mt-2 flex gap-2">
                  <input value={c.promoInput} onChange={(e) => setPromoInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyPromo()} dir="ltr" placeholder={t('أدخل الكود', 'Enter code')}
                    className={`flex-1 min-w-0 h-11 rounded-xl bg-[#F6F4F1] ring-1 outline-none px-3 text-[14px] font-[Inter] font-semibold tracking-wider ${c.promoError ? 'ring-red-300' : 'ring-black/10 focus:ring-2 focus:ring-maroon'}`} />
                  <button onClick={applyPromo} disabled={!c.promoInput} className="h-11 px-4 rounded-xl bg-ink text-white text-[13px] font-bold disabled:opacity-40">{t('تطبيق', 'Apply')}</button>
                </div>
                {c.promoError && <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-red-600 font-semibold"><AlertTriangle size={14} />{t('الكود غير صحيح أو منتهي', 'Invalid or expired code')}</div>}
                <div className="mt-1.5 text-[11px] text-black/40">{t('الخصم على العربون فقط — الباقي نقداً للورشة لا يتغير', 'Applies to the deposit only — the cash balance stays the same')}</div>
              </>
            )}
          </div>
          <div className="relative rounded-3xl p-4 bg-gradient-to-br from-maroon-50 to-white ring-1 ring-maroon/15 overflow-hidden">
            <div className="flex items-center gap-2 text-maroon font-bold text-[13px]"><ShieldCheck size={18} />{t('كيف يعمل العربون؟', 'How the deposit works')}</div>
            <p className="mt-2 text-[13px] leading-[1.75] text-ink/85">
              {t(
                <>تدفع الآن عربوناً <b className="text-maroon font-[Inter]">{fmt2(deposit)}</b> ريال لحجز القطعة، وتدفع الباقي <b className="font-[Inter]">{fmt2(rest)}</b> ريال نقداً للورشة بعد معاينتها. وإذا لم تعجبك القطعة يُرد لك العربون كاملاً.</>,
                <>Pay a <b className="text-maroon font-[Inter]">QAR {fmt2(deposit)}</b> deposit now to reserve the part, then pay the remaining <b className="font-[Inter]">QAR {fmt2(rest)}</b> in cash after inspecting it. If you don’t like the part, your deposit is fully refunded.</>,
              )}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-3 ring-2 ring-ink flex items-center gap-3">
            <div className="w-11 h-8 rounded-md bg-ink text-white grid place-items-center text-[10px] font-[Inter] font-bold">Pay</div>
            <div className="flex-1 text-[13px] font-bold">Apple Pay</div>
            <div className="w-5 h-5 rounded-full bg-ink grid place-items-center"><Check size={12} className="text-white" /></div>
          </div>
          <div className="bg-white rounded-2xl p-3 ring-1 ring-black/5 flex items-center gap-3 opacity-60">
            <div className="w-11 h-8 rounded-md bg-black/5 grid place-items-center"><CreditCard size={16} /></div>
            <div className="flex-1 text-[13px] font-semibold">{t('بطاقة بنكية', 'Debit / credit card')}</div>
          </div>
        </div>
      </Scroll>
      <Footer>
        <Btn kind="dark" className="w-full" onClick={payStart}>{t(<>ادفع <span className="font-[Inter]">{fmt2(deposit)}</span> ريال بـ Apple Pay</>, <>Pay QAR <span className="font-[Inter]">{fmt2(deposit)}</span> with Apple Pay</>)}</Btn>
      </Footer>
      <PaySheet deposit={deposit} />
    </>
  );
}

function PaySheet({ deposit }) {
  const s = useStore();
  const { t } = useL();
  const p = s.cust.pay;
  const open = p === 'sheet' || p === 'faceid' || p === 'done';
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/45" onClick={p === 'sheet' ? payCancel : undefined} />
          {p === 'done' && <Confetti />}
          <motion.div initial={{ y: 420 }} animate={{ y: 0 }} exit={{ y: 420 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="absolute bottom-0 inset-x-0 bg-[#F2F2F7] rounded-t-[32px] px-4 pt-4 pb-9" dir="ltr">
            <div className="flex items-center justify-between">
              <div className="font-[Inter] font-bold text-[19px] flex items-center gap-1"><span className="bg-black text-white rounded-md px-1.5 text-[13px] py-0.5">Pay</span> Apple Pay</div>
              {p === 'sheet' && <button onClick={payCancel} className="w-8 h-8 rounded-full bg-black/10 grid place-items-center"><X size={16} /></button>}
            </div>
            <div className="mt-4 bg-white rounded-2xl divide-y divide-black/5 font-[Inter] text-[14px]">
              <div className="flex items-center gap-3 p-3"><div className="w-11 h-7 rounded bg-gradient-to-br from-[#1a1f71] to-[#3b47c4] text-white text-[9px] font-black grid place-items-center italic">VISA</div><div className="flex-1"><div className="font-semibold">QNB Visa</div><div className="text-black/45 text-[12px]">•••• 4242</div></div></div>
              <div className="flex justify-between p-3"><span className="text-black/45">Merchant</span><span className="font-semibold">CARVO Qatar</span></div>
              <div className="flex justify-between p-3"><span className="text-black/45">Pay CARVO</span><span className="font-bold text-[17px]">QAR {fmt2(deposit)}</span></div>
            </div>
            <div className="h-[150px] grid place-items-center">
              <AnimatePresence mode="wait">
                {p === 'sheet' && (
                  <motion.button key="b" exit={{ opacity: 0 }} onClick={payConfirm} className="flex flex-col items-center gap-2">
                    <div className="w-16 h-16 rounded-2xl ring-2 ring-[#0A84FF] text-[#0A84FF] grid place-items-center"><ScanFace size={36} strokeWidth={1.6} /></div>
                    <span className="text-[13px] text-black/60">{t('انقر للتأكيد بـ Face ID', 'Confirm with Face ID')}</span>
                  </motion.button>
                )}
                {p === 'faceid' && (
                  <motion.div key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                    <div className="relative w-16 h-16 text-[#0A84FF]">
                      <ScanFace size={64} strokeWidth={1.4} />
                      <div className="scanline absolute inset-x-1 h-0.5 bg-[#0A84FF] shadow-[0_0_10px_#0A84FF]" />
                    </div>
                    <span className="text-[13px] text-black/60">Face ID</span>
                  </motion.div>
                )}
                {p === 'done' && (
                  <motion.div key="d" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-2">
                    <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} className="w-16 h-16 rounded-full bg-ok grid place-items-center text-white"><Check size={36} strokeWidth={3} /></motion.div>
                    <span className="text-[14px] font-bold">{t('تم الدفع', 'Done')}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ------------------------------------------------------------------
function Reveal() {
  const s = useStore();
  const { t, L } = useL();
  const o = selectedOffer(s);
  if (!o) return null;
  const w = WORKSHOPS[o.ws] || WORKSHOPS.noor;
  const { deposit, rest } = dealAmounts(s, o);
  const shown = s.cust.revealed;
  const locked = custCancelFrozen(s);
  const toast = (ar, en) => notify('customer', { title: { ar: 'CARVO', en: 'CARVO' }, body: { ar, en }, silent: true, duration: 2200 });
  const sharePickup = () => {
    // 3.8: exactly these fields, no photos
    const msg = t(
      `القطعة: ${L(s.request?.part)} — ${L(PART_TYPES[o.type])} · ${L(CONDITIONS[o.condition])}\nرقم الطلب: ${s.request?.id}\nالورشة: ${L(w)} — ${w.phone}\nالموقع: ${w.mapsUrl}\nساعات الدوام: ${L(w.hours)}\nالباقي نقداً: ${fmt2(rest)} ريال\nكود الاستلام: ${PICKUP_CODE}\nتنبيه: لا تعطِ الكود إلا بعد معاينة القطعة ودفع الباقي`,
      `Part: ${L(s.request?.part)} — ${L(PART_TYPES[o.type])} · ${L(CONDITIONS[o.condition])}\nRequest: ${s.request?.id}\nWorkshop: ${L(w)} — ${w.phone}\nLocation: ${w.mapsUrl}\nHours: ${L(w.hours)}\nCash balance: QAR ${fmt2(rest)}\nPickup code: ${PICKUP_CODE}\nNote: only give the code after inspecting the part and paying the balance`,
    );
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };
  return (
    <>
      <Scroll className="pb-10">
        <Header title={t('تم الحجز بنجاح', 'Reserved successfully')} sub={`${s.request?.id} · ${t('عربون مدفوع', 'Deposit paid')} ${fmt2(deposit)}`} onBack={() => custGo('home')}
          right={<span className="w-9 h-9 rounded-full bg-ok text-white grid place-items-center"><Check size={18} /></span>} />
        <div className="px-4 space-y-3">
          {/* Workshop reveal card */}
          <div className="relative rounded-3xl bg-white ring-1 ring-black/5 overflow-hidden shadow-[0_20px_40px_-24px_rgba(0,0,0,.45)]">
            <motion.div initial={false} animate={{ filter: shown ? 'blur(0px)' : 'blur(9px)', scale: shown ? 1 : 1.02 }} transition={{ duration: 0.9, ease: 'easeOut' }} className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-maroon text-white grid place-items-center font-bold text-[18px]">{L(w).slice(0, 1) === 'و' ? 'ن' : L(w).slice(0, 1)}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[16px] leading-snug">{L(w)}</div>
                  <div className="text-[12px] text-black/55 flex items-center gap-1 mt-0.5"><MapPin size={12} />{L(w.addr)}</div>
                  {w.hours && <div className="text-[12px] text-black/55 flex items-center gap-1 mt-0.5"><Clock size={12} />{L(w.hours)}</div>}
                </div>
                <div className="text-[11px] font-bold text-ok bg-ok/10 rounded-full px-2 py-1">{t('مفتوح الآن', 'Open now')}</div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[[PhoneIcon, t('اتصال', 'Call'), 'bg-ink text-white', () => toast(`جارٍ الاتصال بالورشة ${w.phone || ''}…`, `Calling the workshop ${w.phone || ''}…`)],
                  [MessageCircle, t('واتساب', 'WhatsApp'), 'bg-[#25D366] text-white', () => toast('فتح محادثة واتساب مع الورشة…', 'Opening WhatsApp chat…')],
                  [Navigation, t('خرائط جوجل', 'Google Maps'), 'bg-white ring-1 ring-black/10', () => toast('فتح موقع الورشة على خرائط جوجل…', 'Opening the workshop location in Google Maps…')]].map(([I, l, c, fn], i) => (
                  <button key={i} onClick={fn} disabled={!shown} className={`h-11 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 ${c}`}><I size={15} />{l}</button>
                ))}
              </div>
            </motion.div>
            <AnimatePresence>
              {!shown && (
                <motion.div exit={{ opacity: 0, scale: 1.2 }} transition={{ duration: 0.5 }} className="absolute inset-0 grid place-items-center bg-white/30">
                  <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-14 h-14 rounded-2xl bg-maroon text-white grid place-items-center shadow-xl"><Lock size={26} /></motion.div>
                </motion.div>
              )}
            </AnimatePresence>
            {shown && <motion.div initial={{ x: '-120%' }} animate={{ x: '220%' }} transition={{ duration: 1.1, ease: 'easeInOut' }} className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent skew-x-[-20deg] pointer-events-none" />}
          </div>

          {/* PIN */}
          <motion.div initial={false} animate={{ opacity: shown ? 1 : 0.3, y: shown ? 0 : 10 }} transition={{ delay: shown ? 0.3 : 0 }}
            className={`relative rounded-3xl p-4 text-white bg-gradient-to-br from-maroon via-[#6f1130] to-[#2A0612] overflow-hidden ${shown && s.request?.status === 'confirmed' ? 'glow' : ''}`}>
            <div className="absolute -top-10 -end-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-center justify-between">
              <div className="text-[13px] font-bold text-white/80">{t('كود الاستلام', 'Pickup code')}</div>
              <span className="text-[11px] bg-white/15 rounded-full px-2 py-0.5">{s.request?.status === 'completed' ? t('مستخدم ✓', 'Used ✓') : t('صالح حتى الاستلام', 'Valid until pickup')}</span>
            </div>
            <div className="relative mt-3 flex justify-center gap-2.5" dir="ltr">
              {PICKUP_CODE.split('').map((d, i) => (
                <motion.div key={i + String(shown)} initial={{ scale: 0.3, opacity: 0, rotateX: 90 }} animate={shown ? { scale: 1, opacity: 1, rotateX: 0 } : {}} transition={{ delay: 0.5 + i * 0.15, type: 'spring', stiffness: 400, damping: 18 }}
                  className="w-14 h-16 rounded-2xl bg-white/10 ring-1 ring-white/25 backdrop-blur grid place-items-center text-[34px] font-[Inter] font-extrabold [text-shadow:0_0_18px_rgba(255,255,255,.6)]">{shown ? d : '•'}</motion.div>
              ))}
            </div>
            <div className="relative mt-3 text-[12px] leading-relaxed bg-black/20 rounded-xl px-3 py-2 space-y-1.5">
              <div className="flex gap-2"><ShieldCheck size={15} className="shrink-0 mt-0.5 text-warn" /><span>{t('لا تعطِ الكود إلا بعد معاينة القطعة ودفع الباقي', 'Only share the code after inspecting the part and paying the balance')}</span></div>
              <div className="flex gap-2"><Receipt size={15} className="shrink-0 mt-0.5 text-warn" /><span>{t('الإيصال ووثيقة الضمان لا يصدران إلا بعد أن تدخل الورشة الكود أمامك', 'The receipt and warranty are only issued once the workshop enters the code in front of you')}</span></div>
            </div>
          </motion.div>

          {s.ws.deal?.pickupReported && s.request?.status === 'confirmed' && (
            <div className="rounded-2xl bg-[#E8F1FB] text-[#1D4F80] ring-1 ring-[#BFD6EE] px-3 py-2.5 text-[12px] leading-relaxed">
              <div className="flex gap-2 font-semibold"><Info size={15} className="shrink-0 mt-0.5" />{t('أبلغت الورشة أنك استلمت القطعة، وستتواصل معك الإدارة للتأكد', 'The workshop reports you picked up the part — CARVO will contact you to confirm')}</div>
            </div>
          )}

          {s.request?.status !== 'completed' && (
            <div className="bg-warn/10 text-[#9A6410] rounded-2xl px-3 py-2.5 text-[12px] leading-relaxed flex gap-2">
              <Clock size={15} className="shrink-0 mt-0.5" />
              <span>{t(`احضر خلال ${s.timersCfg.showUpHours} ساعة، وبعدها يحق للورشة إلغاء الحجز`, `Come within ${s.timersCfg.showUpHours} hours — after that the workshop may cancel the reservation`)}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl p-3 ring-1 ring-black/5 text-[13px] space-y-2">
            <div className="flex justify-between"><span className="text-black/55">{t('مدفوع (عربون)', 'Paid (deposit)')}</span><span className="text-ok font-semibold"><QAR v={fmt2(deposit)} /> ✓</span></div>
            <div className="flex justify-between font-bold"><span>{t('الباقي نقداً للورشة', 'Cash due at workshop')}</span><QAR v={fmt2(rest)} /></div>
          </div>

          <Btn kind="ghost" className="w-full" onClick={sharePickup}><Share2 size={17} />{t('مشاركة بيانات الاستلام', 'Share pickup details')}</Btn>

          <div className="pt-1 space-y-2">
            <button disabled={locked} onClick={openReject} className={`w-full h-12 rounded-2xl text-[13px] font-bold flex items-center justify-center gap-2 transition ${locked ? 'bg-black/5 text-black/30' : 'bg-white ring-1 ring-red-200 text-red-600'}`}>
              {locked ? <Lock size={15} /> : <ThumbsUp size={15} className="rotate-180" />}{t('عاينت القطعة ولم تعجبني', "I inspected it and don't want it")}
            </button>
            <button disabled={locked} onClick={openCancelGo} className={`w-full text-[12px] font-semibold flex items-center justify-center gap-1.5 py-1 ${locked ? 'text-black/30' : 'text-black/45 underline underline-offset-4'}`}>
              {locked && <Lock size={12} />}{t('إلغاء قبل الذهاب', 'Cancel before going')}
            </button>
            {locked && <div className="text-[11.5px] text-center text-black/50 bg-black/5 rounded-xl p-2">{s.ws.deal?.pickupReported ? t('الإلغاء مجمّد لأن الورشة أبلغت أنك استلمت القطعة', 'Cancellation is frozen because the workshop reported a pickup') : t('الإلغاء مجمّد لمدة ساعة بعد 5 محاولات كود خاطئة من الورشة', 'Cancellation frozen for 1 hour after 5 wrong code attempts')}</div>}
          </div>
          <ComplaintButton />
        </div>
      </Scroll>
      <RejectSheet />
      <ConfirmSheet open={s.cust.cancelGoOpen} onClose={closeCancelGo} onConfirm={custCancelBeforeGo}
        title={t(`إلغاء الحجز ${s.request?.id || ''} قبل الذهاب؟`, `Cancel ${s.request?.id || ''} before going?`)}
        warn={t('سيُرد لك العربون كاملاً، وقد يستغرق وصوله أياماً حسب البنك', 'Your deposit will be fully refunded; it may take a few days to arrive depending on your bank')} />
      <ComplaintSheet />
    </>
  );
}

// Q-19: warning with the outcome, plus «تراجع» and «تأكيد الإلغاء»
function ConfirmSheet({ open, onClose, onConfirm, title, warn, disabled, children }) {
  const { t } = useL();
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40" onClick={onClose} />
          <motion.div initial={{ y: 420 }} animate={{ y: 0 }} exit={{ y: 420 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }} className="absolute bottom-0 inset-x-0 bg-cream rounded-t-[32px] p-4 pb-9 max-h-[90%] overflow-y-auto no-scrollbar">
            <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
            <div className="text-[17px] font-bold">{title}</div>
            <div className="mt-3 flex gap-2 text-[12.5px] leading-relaxed bg-warn/10 text-[#7A4E08] rounded-xl px-3 py-2.5"><AlertTriangle size={15} className="shrink-0 mt-0.5" />{warn}</div>
            {children}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Btn kind="ghost" onClick={onClose}>{t('تراجع', 'Go back')}</Btn>
              <button disabled={disabled} onClick={onConfirm} className="h-[50px] rounded-2xl font-bold text-[15px] bg-red-600 text-white disabled:opacity-40">{t('تأكيد الإلغاء', 'Confirm cancellation')}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function RejectSheet() {
  const s = useStore();
  const { t, L } = useL();
  return (
    <ConfirmSheet open={s.cust.rejectOpen} onClose={closeReject} onConfirm={confirmReject} disabled={!s.cust.rejectReason}
      title={t('عاينت القطعة ولم تعجبك؟ ما السبب؟', 'Inspected and not happy? Why?')}
      warn={t('سيُرد لك العربون كاملاً، وقد يستغرق وصوله أياماً حسب البنك', 'Your deposit will be fully refunded; it may take a few days to arrive depending on your bank')}>
            <div className="mt-3 space-y-2">
              {REJECT_REASONS.map((r) => (
                <button key={r.id} onClick={() => pickReason(r.id)} className={`w-full p-3.5 rounded-2xl text-start flex items-center gap-3 transition ${s.cust.rejectReason === r.id ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/10'}`}>
                  <span className={`w-5 h-5 rounded-full ring-2 grid place-items-center ${s.cust.rejectReason === r.id ? 'ring-maroon' : 'ring-black/20'}`}>{s.cust.rejectReason === r.id && <span className="w-2.5 h-2.5 rounded-full bg-maroon" />}</span>
                  <span className="text-[13.5px] font-semibold">{L(r)}</span>
                </button>
              ))}
            </div>
    </ConfirmSheet>
  );
}

function Refund() {
  const s = useStore();
  const { t } = useL();
  const o = selectedOffer(s);
  const { deposit } = dealAmounts(s, o);
  return (
    <div className="absolute inset-0 flex flex-col">
      <Header title={t('استرداد العربون', 'Deposit refund')} onBack={() => custGo('home')} />
      <div className="flex-1 px-6 flex flex-col items-center text-center pt-6">
        <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }} className="w-20 h-20 rounded-full bg-ok/10 text-ok grid place-items-center"><RotateCcw size={38} /></motion.div>
        <div className="mt-5 text-[21px] font-bold">{t('سيُرد لك العربون كاملاً', 'Your deposit will be fully refunded')}</div>
        <div className="mt-2 text-[34px] text-ok"><QAR v={fmt2(deposit)} big /></div>
        <div className="mt-1 text-[12.5px] text-black/50">{t('إلى بطاقتك المنتهية بـ 4242 خلال 3–5 أيام عمل', 'To your card ending 4242 within 3–5 business days')}</div>
        <div className="mt-6 w-full bg-white rounded-2xl p-3 ring-1 ring-black/5 text-start text-[12.5px] space-y-2">
          {[[t('تم تسجيل الإلغاء', 'Cancellation recorded'), true], [t('تم إبلاغ الورشة', 'Workshop notified'), true], [t('جارٍ الاسترداد', 'Refund processing'), false]].map(([l, d], i) => (
            <div key={i} className="flex items-center gap-2"><span className={`w-5 h-5 rounded-full grid place-items-center ${d ? 'bg-ok text-white' : 'bg-warn/20 text-[#A86C12]'}`}>{d ? <Check size={12} /> : <Clock size={12} />}</span>{l}</div>
          ))}
        </div>
      </div>
      <div className="px-4 pb-9 space-y-2">
        <Btn className="w-full" onClick={resendRequest}><RotateCcw size={17} />{t('أعد إرسال طلبي للورش', 'Resend my request to workshops')}</Btn>
        <Btn kind="ghost" className="w-full" onClick={() => custGo('home')}>{t('الرئيسية', 'Home')}</Btn>
      </div>
    </div>
  );
}

function ComplaintButton() {
  const s = useStore();
  const { t } = useL();
  return (
    <button onClick={openComplaint} className="w-full h-11 rounded-2xl bg-white ring-1 ring-black/10 text-[12.5px] font-bold text-black/70 flex items-center justify-center gap-2">
      <MessageSquareWarning size={16} />{t('شكوى على هذا الطلب', 'Complaint about this request')} · <span className="font-[Inter]">{s.request?.id}</span>
    </button>
  );
}

function ComplaintSheet() {
  const s = useStore();
  const { t, L } = useL();
  const c = s.cust;
  return (
    <AnimatePresence>
      {c.complaintOpen && (
        <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40" onClick={closeComplaint} />
          <motion.div initial={{ y: 480 }} animate={{ y: 0 }} exit={{ y: 480 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }} className="absolute bottom-0 inset-x-0 bg-cream rounded-t-[32px] p-4 pb-9 max-h-[88%] overflow-y-auto no-scrollbar">
            <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
            <div className="text-[17px] font-bold">{t('تقديم شكوى', 'File a complaint')}</div>
            <div className="text-[12.5px] text-black/50 mt-0.5">{t('مرتبطة بالطلب', 'Linked to request')} <span className="font-[Inter] font-bold text-ink">{s.request?.id}</span></div>
            <div className="mt-3 space-y-1.5">
              {COMPLAINT_REASONS.map((r) => (
                <button key={r.id} onClick={() => pickComplaintReason(r.id)} className={`w-full p-3 rounded-2xl text-start flex items-center gap-3 transition ${c.complaintReason === r.id ? 'bg-maroon-50 ring-2 ring-maroon' : 'bg-white ring-1 ring-black/10'}`}>
                  <span className={`w-5 h-5 rounded-full ring-2 grid place-items-center ${c.complaintReason === r.id ? 'ring-maroon' : 'ring-black/20'}`}>{c.complaintReason === r.id && <span className="w-2.5 h-2.5 rounded-full bg-maroon" />}</span>
                  <span className="text-[13.5px] font-semibold">{L(r)}</span>
                </button>
              ))}
            </div>
            <textarea value={c.complaintText} onChange={(e) => setComplaintText(e.target.value)} rows={3} placeholder={t('اشرح المشكلة (اختياري)', 'Describe the problem (optional)')}
              className={`mt-3 w-full rounded-2xl bg-white ring-1 outline-none p-3 text-[13px] resize-none ${c.complaintFlag ? 'ring-red-300' : 'ring-black/10 focus:ring-maroon'}`} />
            {c.complaintFlag && <div className="mt-1 flex items-center gap-1.5 text-[12px] text-red-600 font-semibold"><AlertTriangle size={14} />{t('يُمنع مشاركة أرقام التواصل', 'Sharing contact details is not allowed')}</div>}
            <Btn className="w-full mt-3" disabled={!c.complaintReason} onClick={submitComplaint}>{t('إرسال الشكوى', 'Submit complaint')}</Btn>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Cancelled() {
  const s = useStore();
  const { t, L } = useL();
  const o = selectedOffer(s);
  const { deposit } = dealAmounts(s, o);
  const r = s.request;
  const noshow = r?.cancelBy === 'noshow';
  return (
    <div className="absolute inset-0 flex flex-col">
      <Header title={noshow || r?.cancelBy === 'admin' ? t('أُلغي الحجز', 'Reservation cancelled') : t('ألغت الورشة الصفقة', 'Workshop cancelled the deal')} sub={r?.id} onBack={() => custGo('home')} />
      <div className="flex-1 px-6 flex flex-col items-center text-center pt-4 overflow-y-auto no-scrollbar">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} className="w-20 h-20 rounded-full bg-black/5 text-black/60 grid place-items-center"><Ban size={36} /></motion.div>
        <div className="mt-4 text-[19px] font-bold leading-snug">{noshow ? t(`ألغت الورشة الحجز لعدم الحضور خلال ${s.timersCfg.showUpHours} ساعة`, `The workshop cancelled — you didn't come within ${s.timersCfg.showUpHours}h`) : r?.cancelBy === 'admin' ? t('قررت إدارة CARVO إلغاء الصفقة', 'CARVO admin cancelled the deal') : t('نعتذر، ألغت الورشة الصفقة', 'Sorry, the workshop cancelled the deal')}</div>
        {!noshow && <div className="mt-1 text-[13px] text-black/55">{t('السبب:', 'Reason:')} <b className="text-ink">{L(r?.cancelReason)}</b></div>}
        {(
          <div className="mt-4 w-full bg-ok/5 ring-1 ring-ok/20 rounded-2xl p-3">
            <div className="text-[12.5px] text-ok font-bold">{t('يُرد لك العربون كاملاً', 'Your deposit is fully refunded')}</div>
            <div className="mt-1 text-[26px] text-ok"><QAR v={fmt2(deposit)} big /></div>
            <div className="text-[11.5px] text-black/50">{t('إلى بطاقتك المنتهية بـ 4242 — قد يستغرق وصوله أياماً حسب البنك', 'To your card ending 4242 — may take a few days depending on your bank')}</div>
          </div>
        )}
        <div className="mt-4 w-full"><ComplaintButton /></div>
      </div>
      <div className="px-4 pb-9 pt-2 space-y-2">
        <Btn className="w-full" onClick={resendRequest}><RotateCcw size={17} />{t('أعد إرسال طلبي للورش', 'Resend my request to workshops')}</Btn>
        <Btn kind="ghost" className="w-full" onClick={() => custGo('home')}>{t('الرئيسية', 'Home')}</Btn>
      </div>
      <ComplaintSheet />
    </div>
  );
}

function ReceiptScreen() {
  const s = useStore();
  const { t, L } = useL();
  const o = selectedOffer(s);
  if (!o) return null;
  const w = WORKSHOPS[o.ws] || WORKSHOPS.noor;
  const { price, discount, deposit, rest } = dealAmounts(s, o);
  const refurb = o.type === 'refurb';
  const Row = ({ a, b }) => <div className="flex justify-between gap-3"><span className="text-black/50 shrink-0">{a}</span><span className="font-semibold text-end">{b}</span></div>;
  const Sec = ({ title, children }) => (
    <div className="px-4 py-3 border-b border-dashed border-black/10 space-y-1.5 text-[12.5px]">
      <div className="text-[11px] font-bold text-black/40 tracking-wide">{title}</div>
      {children}
    </div>
  );
  return (
    <>
    <Scroll className="pb-10">
      <Confetti count={28} />
      <div className="pt-[60px] px-6 flex flex-col items-center text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} transition={{ duration: 0.6 }} className="w-20 h-20 rounded-full bg-ok text-white grid place-items-center shadow-[0_14px_30px_-10px_rgba(31,157,107,.8)]"><Check size={42} strokeWidth={3} /></motion.div>
        <div className="mt-4 text-[22px] font-bold">{t('اكتملت الصفقة ✓', 'Deal completed ✓')}</div>
        <div className="text-[12.5px] text-black/50">{t('شكراً لاستخدامك CARVO', 'Thanks for using CARVO')}</div>
      </div>
      <div className="mx-4 mt-5 bg-white rounded-3xl ring-1 ring-black/5 overflow-hidden">
        <div className="p-4 flex items-center justify-between border-b border-dashed border-black/10">
          <Logo />
          <div className="text-end text-[11px] text-black/45 font-[Inter]"><span dir="ltr">R-2026-{s.request?.id?.slice(2)}</span><br /><span dir="ltr">06 Dec 2026 · 4:12 PM</span></div>
        </div>
        <Sec title={t('البائع', 'Seller')}>
          <Row a={t('الورشة', 'Workshop')} b={L(w)} />
          <Row a={t('العنوان', 'Address')} b={L(w.addr)} />
          <Row a={t('السجل التجاري', 'Commercial reg.')} b={<span className="font-[Inter]">{w.cr || '—'}</span>} />
          <Row a={t('الهاتف', 'Phone')} b={<span className="font-[Inter]" dir="ltr">{w.phone || '—'}</span>} />
        </Sec>
        <Sec title={t('الوسيط', 'Intermediary')}>
          <Row a={L(CARVO_INFO)} b={<span>{t('س.ت', 'CR')} <span className="font-[Inter]">{CARVO_INFO.cr}</span></span>} />
        </Sec>
        <Sec title={t('القطعة', 'Item')}>
          <Row a={t('الطلب / العرض', 'Request / offer')} b={<span className="font-[Inter]">{s.request?.id} · {o.id}</span>} />
          <Row a={t('القطعة', 'Part')} b={`${t('مصباح أمامي يمين', 'Front-right headlight')} · ${L(s.request?.car)}`} />
          <Row a={t('النوع', 'Type')} b={L(PART_TYPES[o.type])} />
          <Row a={t('الحالة', 'Condition')} b={`${refurb ? t('قطعة مجدّدة', 'Refurbished part') : t('قطعة مستعملة', 'Used part')} · ${L(CONDITIONS[o.condition])}`} />
          <Row a={t('الكمية', 'Quantity')} b={<span className="font-[Inter]">1</span>} />
          <Row a={t('الاستلام بالكود', 'Picked up with code')} b={<span className="font-[Inter]" dir="ltr">{new Date(s.request?.completedAt || Date.now()).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>} />
          {o.partNo && <Row a={t('رقم القطعة', 'Part number')} b={<span className="font-[Inter]" dir="ltr">{o.partNo}</span>} />}
        </Sec>
        <Sec title={t('المبالغ', 'Amounts')}>
          <Row a={t('سعر القطعة', 'Price')} b={<QAR v={fmt2(price)} />} />
          {discount > 0 && <Row a={<>{t('خصم على العربون', 'Deposit discount')} (<span className="font-[Inter]">{s.cust.promo}</span>)</>} b={<span dir="ltr">− <QAR v={fmt2(discount)} /></span>} />}
          <Row a={t('عربون (Apple Pay)', 'Deposit (Apple Pay)')} b={<QAR v={fmt2(deposit)} />} />
          <Row a={t('نقداً للورشة', 'Cash to workshop')} b={<QAR v={fmt2(rest)} />} />
        </Sec>
        <div className={`px-4 py-3 text-[12px] font-semibold flex items-start gap-2 ${o.warranty ? 'bg-ok/5 text-ok' : 'bg-black/[.03] text-black/60'}`}>
          <BadgeCheck size={15} className="shrink-0 mt-0.5" />
          {o.warranty
            ? t(`ضمان البائع: ${o.warranty} يوماً تبدأ من تاريخ هذا الإيصال`, `Seller warranty: ${o.warranty} days from the date of this receipt`)
            : t('بيعت القطعة بدون ضمان بعد معاينة المشتري لها', 'Sold without warranty after inspection by the buyer')}
        </div>
        <div className="px-4 py-2.5 text-center text-[10.5px] text-black/40 border-t border-black/5">{t('صادر إلكترونياً من منصة CARVO نيابة عن البائع', 'Issued electronically by the CARVO platform on behalf of the seller')}</div>
      </div>
      <div className="mx-4 mt-3 bg-white rounded-3xl p-4 ring-1 ring-black/5 text-center">
        <AnimatePresence mode="wait">
          {s.cust.ratingSent ? (
            <motion.div key="sent" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-2">
              <div className="text-[15px] font-bold">{t('شكراً لتقييمك!', 'Thanks for your rating!')}</div>
              <div className="mt-1"><Stars value={s.cust.rating} size={18} /></div>
            </motion.div>
          ) : (
            <motion.div key="ask" exit={{ opacity: 0 }}>
              <div className="text-[15px] font-bold">{t('كيف كانت تجربتك مع الورشة؟', 'How was the workshop?')}</div>
              <div className="mt-3 flex justify-center gap-2" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button key={n} whileTap={{ scale: 0.8 }} animate={{ scale: s.cust.rating >= n ? [1, 1.3, 1] : 1 }} onClick={() => setRating(n)} className={s.cust.rating >= n ? 'text-warn' : 'text-black/15'}>
                    <Star size={34} fill="currentColor" strokeWidth={1} />
                  </motion.button>
                ))}
              </div>
              <Btn className="w-full mt-4" disabled={!s.cust.rating} onClick={sendRating}>{t('إرسال التقييم', 'Submit rating')}</Btn>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mx-4 mt-3"><ComplaintButton /></div>
    </Scroll>
    <ComplaintSheet />
    </>
  );
}

function MyRequests() {
  const s = useStore();
  const { t, L } = useL();
  const r = s.request;
  const items = [
    ...(r ? [{ id: r.id, part: L(r.part), car: L(r.car), status: r.status === 'pending' && s.offers.length ? 'offers' : r.status, live: true }] : []),
    { id: 'P-098', part: t('مرآة جانبية يسار', 'Left side mirror'), car: t('لكزس ES 2016', 'Lexus ES 2016'), status: 'completed' },
    { id: 'P-071', part: t('الرديتر', 'Radiator'), car: t('تويوتا كامري 2018', 'Toyota Camry 2018'), status: 'refunded' },
  ];
  return (
    <>
      <Scroll className="pb-28">
        <Header title={t('طلباتي', 'My requests')} />
        <div className="px-4 space-y-2.5">
          {items.map((it) => (
            <button key={it.id} onClick={() => it.live && custGo(screenFor(r.status))}
              className={`w-full bg-white rounded-2xl p-3 ring-1 flex items-center gap-3 text-start ${it.live ? 'ring-maroon/20' : 'ring-black/5'}`}>
              <div className="w-12 h-12 rounded-xl bg-black/5 grid place-items-center"><Car size={20} className="text-black/50" /></div>
              <div className="flex-1 min-w-0"><div className="text-[11px] text-black/40 font-[Inter]">{it.id}</div><div className="text-[13.5px] font-bold truncate">{it.part}</div><div className="text-[12px] text-black/50 truncate">{it.car}</div></div>
              <StatusPill status={it.status} />
            </button>
          ))}
        </div>
      </Scroll>
      <TabBar active="mine" />
    </>
  );
}

// ------------------------------------------------------------------
// 3.1 / 2.4: first-time customer registration, after the OTP and before the request is sent
// ------------------------------------------------------------------
function Register() {
  const s = useStore();
  const { t } = useL();
  const c = s.cust;
  const bad = c.regTried;
  const emailBad = !!c.regEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.regEmail);
  const Check2 = ({ on, onClick, children, required, invalid }) => (
    <button onClick={onClick} className={`w-full flex items-start gap-2.5 text-start p-2.5 rounded-xl transition ${invalid ? 'bg-red-50 ring-1 ring-red-200' : ''}`}>
      <span className={`mt-0.5 w-5 h-5 rounded-md shrink-0 grid place-items-center ring-2 ${on ? 'bg-maroon ring-maroon text-white' : 'ring-black/20 bg-white'}`}>{on && <Check size={13} strokeWidth={3} />}</span>
      <span className="text-[12.5px] leading-relaxed">{children}{required && <span className="text-red-600"> *</span>}</span>
    </button>
  );
  return (
    <>
      <Scroll className="pb-32">
        <Header title={t('أكمل تسجيلك', 'Complete your sign-up')} sub={t('مرة واحدة فقط — طلبك محفوظ', 'Only once — your request is saved')} />
        <div className="px-4 space-y-3">
          <div className="bg-ok/5 ring-1 ring-ok/20 rounded-2xl px-3 py-2.5 text-[12px] text-ok font-semibold flex items-center gap-2"><BadgeCheck size={15} />{t('تم التحقق من رقمك', 'Number verified')} <span dir="ltr" className="font-[Inter]">{CUSTOMER.phone}</span></div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold">{t('الاسم', 'Name')}<span className="text-red-600"> *</span></div>
            <TextIn value={c.regName} onChange={(v) => setCustField({ regName: v.slice(0, 40) })} placeholder={t('اسمك كما تحب أن تناديك الورشة', 'Your name')} invalid={bad && c.regName.trim().length < 2} />
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold">{t('البريد الإلكتروني', 'Email')} <span className="text-black/40 font-semibold text-[12px]">({t('اختياري', 'optional')})</span></div>
            <TextIn type="email" dir="ltr" value={c.regEmail} onChange={(v) => setCustField({ regEmail: v.trim() })} placeholder="name@example.com" invalid={emailBad} />
            {emailBad && <div className="mt-1 text-[11.5px] text-red-600 font-semibold">{t('صيغة البريد غير صحيحة', 'Invalid email format')}</div>}
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold">{t('لغتك', 'Your language')}<span className="text-red-600"> *</span></div>
            <div className={`grid grid-cols-2 gap-2 rounded-2xl ${bad && !c.regLang ? 'ring-1 ring-red-300 p-1' : ''}`}>
              {[['ar', 'العربية'], ['en', 'English']].map(([k, l]) => <Chip key={k} active={c.regLang === k} onClick={() => setCustField({ regLang: k })}>{l}</Chip>)}
            </div>
            <div className="mt-1 text-[11px] text-black/45">{t('تصلك الإشعارات والرسائل بهذه اللغة', 'Notifications and messages are sent in this language')}</div>
          </div>
          <div className="bg-white rounded-2xl ring-1 ring-black/5 p-2">
            <div className="flex gap-2 text-[12px] leading-relaxed text-black/65 p-2"><ShieldCheck size={16} className="shrink-0 mt-0.5 text-maroon" />{t('إشعار الخصوصية: نستخدم رقمك واسمك لإتمام طلباتك فقط. رقمك لا يظهر لأي ورشة قبل دفع العربون، ويختفي من لوحتها بعد انتهاء الصفقة.', 'Privacy notice: we use your name and number only to fulfil your requests. Your number is hidden from workshops until you pay a deposit, and removed from their screen once the deal ends.')}</div>
            <Check2 on={c.consentTerms} onClick={() => setCustField({ consentTerms: !c.consentTerms })} required invalid={bad && !c.consentTerms}>{t(<>أوافق على <u>الشروط والأحكام</u> و<u>سياسة الخصوصية</u></>, <>I accept the <u>terms</u> and <u>privacy policy</u></>)}</Check2>
            <Check2 on={c.consentWa} onClick={() => setCustField({ consentWa: !c.consentWa })}>{t('أوافق على استلام رسائل الطلب عبر الواتساب', 'I agree to receive request messages on WhatsApp')}</Check2>
          </div>
          {bad && !regValid(c) && <div className="text-[12px] text-red-600 font-semibold flex items-center gap-1.5"><AlertTriangle size={14} />{t('أكمل الحقول المطلوبة', 'Please complete the required fields')}</div>}
        </div>
      </Scroll>
      <Footer>
        <Btn className="w-full" onClick={submitRegistration}><Zap size={18} />{t('تسجيل وإرسال الطلب للورش', 'Sign up & send to workshops')}</Btn>
      </Footer>
    </>
  );
}
