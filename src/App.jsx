import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, RotateCcw, Square, Smartphone, Store, Radio, Check, LayoutDashboard, MonitorPlay, Hand, Coins } from 'lucide-react';
import { useStore, setView, setLang } from './lib/store';
import { BEATS, STEPS, storyPlay, storyPause, storyNext, storyStop, demoReset } from './lib/story';
import { tx } from './lib/data';
import { Logo, LogoMark, Phone } from './ui/kit';
import CustomerApp from './customer/CustomerApp';
import WorkshopApp from './workshop/WorkshopApp';
import AdminDashboard from './admin/AdminDashboard';
import RevenueView from './admin/RevenueView';
import MobileApp from './MobileApp';

function useWin() {
  const [w, setW] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const f = () => setW({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return w;
}

export default function App() {
  const s = useStore();
  const rtl = s.lang === 'ar';
  const { w } = useWin();
  useEffect(() => { document.documentElement.dir = rtl ? 'rtl' : 'ltr'; document.documentElement.lang = s.lang; }, [rtl, s.lang]);
  const forced = new URLSearchParams(window.location.search).get('app');
  if (forced === 'customer' || forced === 'workshop' || (!forced && w < 760)) return <MobileApp initial={forced === 'workshop' ? 'workshop' : 'customer'} />;
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="h-screen flex flex-col overflow-hidden stage-bg text-white">
      <TopBar />
      {s.view === 'live' ? <Stage /> : s.view === 'revenue' ? <RevenueView /> : <AdminDashboard />}
      {s.view === 'live' && <Journey />}
    </div>
  );
}

function TopBar() {
  const s = useStore();
  const t = (ar, en) => (s.lang === 'ar' ? ar : en);
  const st = s.story;
  const active = st.beat >= 0 && !st.done;
  return (
    <div className="relative z-30 h-16 shrink-0 px-6 flex items-center gap-5 bg-white/[.04] backdrop-blur-xl border-b border-white/10">
      <div className="flex items-center gap-3">
        <Logo dark />
        <span className="hidden xl:block text-[12px] text-white/45 border-s border-white/15 ps-3">{t('قطعتك من الورش المتخصصة… بضغطة زر', 'Your part from specialist workshops… in one tap')}</span>
      </div>
      <div className="flex-1 flex justify-center">
        <div className="relative flex bg-white/[.06] ring-1 ring-white/10 rounded-xl p-1">
          {[['live', t('عرض مباشر', 'Live demo'), MonitorPlay], ['admin', t('لوحة الإدارة', 'Admin dashboard'), LayoutDashboard], ['revenue', t('نموذج الربح', 'Business model'), Coins]].map(([id, l, I]) => (
            <button key={id} onClick={() => setView(id)} className={`relative h-9 px-4 rounded-lg text-[13px] font-bold flex items-center gap-2 transition ${s.view === id ? 'text-ink' : 'text-white/60 hover:text-white'}`}>
              {s.view === id && <motion.span layoutId="viewtab" className="absolute inset-0 bg-white rounded-lg" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <I size={15} className="relative" /><span className="relative">{l}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="flex bg-white/[.06] ring-1 ring-white/10 rounded-xl p-1 text-[12.5px] font-bold">
          {[['ar', 'العربية'], ['en', 'English']].map(([k, l]) => (
            <button key={k} onClick={() => setLang(k)} className={`h-8 px-3 rounded-lg transition ${s.lang === k ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <button onClick={() => { storyStop(); demoReset(); }} title={t('إعادة ضبط العرض', 'Reset demo')} className="h-10 px-3 rounded-xl bg-white/[.06] ring-1 ring-white/10 text-white/70 hover:text-white text-[12.5px] font-bold flex items-center gap-1.5">
          <RotateCcw size={15} />{t('إعادة الضبط', 'Reset')}
        </button>
        <button onClick={() => (st.playing ? storyPause() : storyPlay())}
          className="relative h-10 px-5 rounded-xl bg-maroon hover:bg-maroon-600 text-white text-[14px] font-bold flex items-center gap-2 shadow-[0_10px_30px_-8px_rgba(138,21,56,.9)] ring-1 ring-white/10 overflow-hidden">
          {!active && <span className="absolute inset-0 shine" />}
          {st.playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          <span className="relative">{st.playing ? t('إيقاف مؤقت', 'Pause') : active ? t('متابعة القصة', 'Resume story') : t('تشغيل القصة', 'Play story')}</span>
        </button>
      </div>
    </div>
  );
}

function Stage() {
  const s = useStore();
  const { w, h } = useWin();
  const avail = h - 64 - 74 - 64;
  const scale = Math.max(0.5, Math.min(1, avail / 812, (w - 440) / (390 * 2)));
  const t = (ar, en) => (s.lang === 'ar' ? ar : en);
  return (
    <div className="relative flex-1 min-h-0">
      <div className="absolute inset-0 grid-lines pointer-events-none" />
      <div dir="ltr" className="relative h-full flex items-center justify-center gap-6 px-6">
        <PhoneCol label={t('العميل', 'Customer')} sub={t('تطبيق محمد', "Mohammed's app")} icon={Smartphone} pulse={s.pulse.customer}>
          <Phone who="customer" pulse={s.pulse.customer} scale={scale}><CustomerApp /></Phone>
        </PhoneCol>
        <Hub scale={scale} />
        <PhoneCol label={t('الورشة', 'Workshop')} sub={t('ورشة النور · المنطقة الصناعية', 'Al Noor · Industrial Area')} icon={Store} pulse={s.pulse.workshop}>
          <Phone who="workshop" pulse={s.pulse.workshop} scale={scale} variant="titanium"><WorkshopApp /></Phone>
        </PhoneCol>
      </div>
    </div>
  );
}

function PhoneCol({ label, sub, icon: I, children, pulse }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2.5" dir="auto">
        <motion.div key={pulse} animate={pulse ? { scale: [1, 1.25, 1] } : {}} className="w-8 h-8 rounded-xl bg-white/10 ring-1 ring-white/15 grid place-items-center"><I size={16} /></motion.div>
        <div><div className="text-[15px] font-bold leading-tight">{label}</div><div className="text-[11.5px] text-white/45">{sub}</div></div>
      </div>
      {children}
    </div>
  );
}

function Hub({ scale }) {
  const s = useStore();
  const lang = s.lang;
  const t = (ar, en) => (lang === 'ar' ? ar : en);
  const st = s.story;
  const beat = BEATS[st.beat];
  const showCaption = st.beat >= 0;
  const H = 812 * scale;
  const toLeft = s.flow.to === 'customer';
  return (
    <div className="w-[340px] shrink-0 flex flex-col items-center justify-between" style={{ height: H }} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* sync node */}
      <div className="w-full pt-6">
        <div className="relative h-24" dir="ltr">
          <div className="absolute top-1/2 inset-x-0 h-px bg-gradient-to-r from-white/5 via-white/25 to-white/5" />
          <AnimatePresence>
            {s.flow.key > 0 && (
              <motion.div key={s.flow.key} className="absolute top-1/2 -mt-[5px] w-[10px] h-[10px] rounded-full bg-[#ff5c8a] shadow-[0_0_16px_4px_rgba(255,92,138,.7)]"
                initial={{ left: '50%', opacity: 1 }} animate={{ left: toLeft ? '0%' : '100%', opacity: [1, 1, 0] }} transition={{ duration: 0.75, ease: 'easeIn' }} />
            )}
          </AnimatePresence>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 radar text-maroon"><span /><span /><span /></div>
              <div className="absolute inset-2 rounded-full bg-gradient-to-br from-[#2a1018] to-[#12090c] ring-1 ring-white/15 grid place-items-center shadow-[0_0_40px_rgba(138,21,56,.5)]"><LogoMark size={34} /></div>
            </div>
          </div>
        </div>
        <div className="text-center text-[12px] text-white/50 -mt-1 flex items-center justify-center gap-1.5"><Radio size={13} className="text-[#ff5c8a]" />{t('مزامنة لحظية بين التطبيقين', 'Real-time sync between both apps')}</div>
      </div>

      {/* event log */}
      <div className="w-full flex-1 min-h-0 mt-5 overflow-hidden">
        <div className="text-[11px] font-bold tracking-wider text-white/35 mb-2 uppercase">{t('سجل الأحداث المباشر', 'Live event log')}</div>
        <div className="space-y-1.5">
          <AnimatePresence initial={false}>
            {s.events.map((e) => (
              <motion.div key={e.id} layout initial={{ opacity: 0, y: -12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-xl bg-white/[.05] ring-1 ring-white/10 px-3 py-2 text-[12px]">
                <span className={`shrink-0 text-[10px] font-bold rounded-md px-1.5 py-0.5 ${e.to === 'customer' ? 'bg-sky-400/15 text-sky-300' : 'bg-amber-400/15 text-amber-300'}`}>
                  {e.to === 'customer' ? t('← العميل', '← Customer') : t('الورشة →', 'Workshop →')}
                </span>
                <span className="min-w-0"><span className="block truncate text-white/85 font-semibold">{tx(e.title, lang)}</span><span className="block truncate text-white/45 text-[11px]">{tx(e.body, lang)}</span></span>
              </motion.div>
            ))}
          </AnimatePresence>
          {s.events.length === 0 && <div className="text-[12px] text-white/30 rounded-xl ring-1 ring-dashed ring-white/10 px-3 py-3">{t('ستظهر هنا الأحداث المتزامنة بين الهاتفين', 'Synced events between both phones appear here')}</div>}
        </div>
      </div>

      {/* caption */}
      <div className="w-full pb-2">
        <AnimatePresence mode="wait">
          {showCaption ? (
            <motion.div key={st.beat + (st.done ? 'd' : '')} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
              className="relative rounded-2xl bg-white text-ink p-4 shadow-[0_24px_50px_-16px_rgba(0,0,0,.7)]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-maroon">{t('الخطوة', 'Step')} {(beat?.step ?? 7) + 1}/8 · {tx(STEPS[beat?.step ?? 7], lang)}</span>
                <span className="text-[10.5px] font-[Inter] text-black/35">{st.beat + 1}/{BEATS.length}</span>
              </div>
              <p className="text-[14px] leading-[1.7] font-semibold">{st.done ? t('انتهت القصة ✓ — جرّب أي خطوة يدوياً الآن', 'Story complete ✓ — now try any step by hand') : tx(beat?.caption, lang)}</p>
              {st.playing && !st.done && (
                <div className="mt-3 h-1 rounded-full bg-black/5 overflow-hidden"><motion.div key={st.beat} className="h-full bg-maroon" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: (beat?.dur || 2500) / 1000, ease: 'linear' }} /></div>
              )}
              <div className="mt-3 flex items-center gap-2">
                {!st.done && (
                  <button onClick={() => (st.playing ? storyPause() : storyPlay())} className="h-8 px-3 rounded-lg bg-ink text-white text-[12px] font-bold flex items-center gap-1.5">
                    {st.playing ? <><Pause size={13} fill="currentColor" />{t('إيقاف', 'Pause')}</> : <><Play size={13} fill="currentColor" />{t('متابعة', 'Play')}</>}
                  </button>
                )}
                {!st.done && <button onClick={storyNext} className="h-8 px-3 rounded-lg bg-black/5 text-[12px] font-bold flex items-center gap-1.5"><SkipForward size={13} />{t('التالي', 'Next')}</button>}
                {st.done && <button onClick={storyPlay} className="h-8 px-3 rounded-lg bg-maroon text-white text-[12px] font-bold flex items-center gap-1.5"><RotateCcw size={13} />{t('إعادة التشغيل', 'Replay')}</button>}
                <button onClick={storyStop} className="h-8 px-3 rounded-lg text-black/45 text-[12px] font-bold flex items-center gap-1.5 ms-auto"><Square size={11} fill="currentColor" />{t('وضع يدوي', 'Manual mode')}</button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-2xl bg-white/[.05] ring-1 ring-white/10 p-4 text-center">
              <Hand size={20} className="mx-auto text-white/50" />
              <div className="mt-2 text-[13px] font-bold">{t('الوضع اليدوي', 'Manual mode')}</div>
              <div className="text-[12px] text-white/50 mt-1 leading-relaxed">{t('اضغط «اطلب قطعة» في هاتف العميل، أو شغّل القصة لعرض تلقائي كامل.', 'Tap “Request a part” on the customer phone, or play the story for a full auto demo.')}</div>
              <button onClick={storyPlay} className="mt-3 h-9 px-4 rounded-xl bg-maroon text-white text-[13px] font-bold inline-flex items-center gap-2"><Play size={14} fill="currentColor" />{t('تشغيل القصة', 'Play story')}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Journey() {
  const s = useStore();
  const lang = s.lang;
  const cur = s.story.beat >= 0 && !s.story.done ? BEATS[s.story.beat].step : s.step;
  const done = s.request?.status === 'completed' && s.cust.ratingSent;
  return (
    <div className="h-[74px] shrink-0 px-10 flex items-center border-t border-white/10 bg-black/30 backdrop-blur-xl">
      <div className="relative w-full flex items-center justify-between">
        <div className="absolute top-[13px] inset-x-[30px] h-[2px] bg-white/10 rounded" />
        <motion.div className="absolute top-[13px] start-[30px] h-[2px] bg-gradient-to-r from-maroon to-[#ff5c8a] rounded" initial={false}
          animate={{ width: `calc((100% - 60px) * ${(done ? 7 : cur) / 7})` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        {STEPS.map((stp, i) => {
          const state = done || i < cur ? 'done' : i === cur ? 'cur' : 'todo';
          return (
            <div key={i} className="relative flex flex-col items-center gap-1.5 w-[60px]">
              <motion.div animate={state === 'cur' ? { scale: [1, 1.15, 1] } : { scale: 1 }} transition={{ repeat: state === 'cur' ? Infinity : 0, duration: 1.6 }}
                className={`w-7 h-7 rounded-full grid place-items-center text-[11px] font-[Inter] font-bold ring-4 ring-[#120c0f] ${state === 'done' ? 'bg-maroon text-white' : state === 'cur' ? 'bg-white text-maroon shadow-[0_0_20px_rgba(255,92,138,.8)]' : 'bg-[#2a2a30] text-white/40'}`}>
                {state === 'done' ? <Check size={14} strokeWidth={3} /> : i + 1}
              </motion.div>
              <span className={`text-[11.5px] whitespace-nowrap font-semibold ${state === 'cur' ? 'text-white' : state === 'done' ? 'text-white/70' : 'text-white/35'}`}>{tx(stp, lang)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
