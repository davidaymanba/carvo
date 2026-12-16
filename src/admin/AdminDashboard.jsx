import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, LabelList,
} from 'recharts';
import {
  Target, Timer, ShoppingCart, ThumbsDown, Banknote, Wallet, Store, Repeat, LogOut, BellRing, AlertTriangle,
  ArrowUpRight, ArrowDownRight, Clock, Settings2, Receipt, RotateCcw, CreditCard, CheckCircle2, Table2,
} from 'lucide-react';
import { useStore, setTier, setTimerCfg, realert, adminToast, dealAmounts, setManualApproval, adminTab } from '../lib/store';
import { AdminNav, AdminScreen, AdminDrawer, PickupDecision, exportCSV } from './AdminScreens';
import { fmt, fmt2, commission, tx } from '../lib/data';

const C_REQ = '#A8244C';
const C_DEAL = '#1E88B5';

function useA() {
  const s = useStore();
  return { s, t: (ar, en) => (s.lang === 'ar' ? ar : en), rtl: s.lang === 'ar', L: (o) => tx(o, s.lang) };
}

const Card = ({ children, className = '' }) => <div className={`bg-white rounded-2xl ring-1 ring-black/5 shadow-[0_8px_24px_-18px_rgba(0,0,0,.25)] ${className}`}>{children}</div>;
const CardHead = ({ icon: I, title, right, sub }) => (
  <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
    <div className="flex items-center gap-2.5">
      {I && <div className="w-8 h-8 rounded-xl bg-maroon-50 text-maroon grid place-items-center"><I size={16} /></div>}
      <div><div className="font-bold text-[15px] text-ink">{title}</div>{sub && <div className="text-[12px] text-black/45">{sub}</div>}</div>
    </div>
    {right}
  </div>
);

// deterministic mock series
function series() {
  const out = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(2026, 11, 6 - i);
    const base = 44 + Math.round(18 * Math.sin((30 - i) / 4.2) + (30 - i) * 0.9);
    const wk = d.getDay() === 5 ? -14 : 0;
    const req = Math.max(18, base + wk + ((i * 7) % 9));
    const deals = Math.round(req * (0.36 + ((i * 13) % 10) / 100));
    out.push({ d: `${d.getDate()}/${d.getMonth() + 1}`, req, deals });
  }
  return out;
}

export default function AdminDashboard() {
  const { s, t, rtl, L } = useA();
  const data = useMemo(series, []);
  const live = s.request;
  const amounts = dealAmounts(s);
  const liveDeposit = live && ['confirmed', 'completed', 'refunded', 'cancelled'].includes(live.status) ? amounts.deposit : 0;
  const liveRefunded = live && (live.status === 'refunded' || (live.status === 'cancelled' && live.cancelBy === 'workshop'));

  const kpis = [
    [Target, t('تغطية العروض', 'Offer coverage'), '87%', '+4.2', true, t('طلبات حصلت على عرض واحد+', 'Requests with ≥1 offer')],
    [Timer, t('متوسط وقت أول عرض', 'Avg. time to 1st offer'), t('18 دقيقة', '18 min'), '−3.1', true, t('أسرع من الشهر الماضي', 'Faster than last month')],
    [ShoppingCart, t('نسبة الشراء', 'Conversion'), '41%', '+2.6', true, t('من الطلب إلى العربون', 'Request → deposit')],
    [ThumbsDown, t('الرفض عند المعاينة', 'Rejected at inspection'), '6%', '−0.8', true, t('عربون مسترد', 'Deposit refunded')],
    [Banknote, t('المبيعات', 'GMV'), `${fmt(184500 + (live?.status === 'completed' ? amounts.price : 0))}`, '+12.4', true, t('ريال قطري', 'QAR')],
    [Wallet, t('صافي العمولة', 'Net commission'), `${fmt(19870 + (live?.status === 'completed' ? amounts.deposit : 0))}`, '+9.8', true, t('ريال بعد رسوم البوابة', 'QAR after gateway fees')],
    [Store, t('الورش النشطة أسبوعياً', 'Weekly active workshops'), '46', '+5', true, t('من 63 ورشة مسجلة', 'of 63 registered')],
    [Repeat, t('العملاء العائدون', 'Returning customers'), '23%', '+1.9', true, t('طلبوا أكثر من مرة', 'Ordered more than once')],
    [LogOut, t('ترك صفحة الدفع', 'Payment drop-off'), '9%', '+0.6', false, t('بحاجة لمتابعة', 'Needs attention')],
  ];

  const statusMap = {
    pending: [t('بانتظار العروض', 'Awaiting offers'), 'bg-amber-50 text-amber-700 ring-amber-200'],
    offers: [t('وصلت عروض', 'Offers in'), 'bg-sky-50 text-sky-700 ring-sky-200'],
    confirmed: [t('صفقة مؤكدة', 'Confirmed'), 'bg-maroon-50 text-maroon ring-maroon/20'],
    completed: [t('مكتملة', 'Completed'), 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    refunded: [t('ملغاة بعد الدفع', 'Cancelled after payment'), 'bg-zinc-100 text-zinc-600 ring-zinc-200'],
    cancelled: [t('ألغتها الورشة', 'Cancelled by workshop'), 'bg-zinc-100 text-zinc-600 ring-zinc-200'],
  };
  const liveStatus = live ? (live.status === 'pending' && s.offers.length ? 'offers' : live.status) : null;
  const rows = [
    ...(live ? [{ id: live.id, car: L(live.car), part: L(live.part), offers: s.offers.length, st: liveStatus, ago: t('الآن', 'now'), live: true, amount: s.cust.selectedId ? amounts.price : null }] : []),
    { id: 'P-124', car: t('نيسان صني 2015', 'Nissan Sunny 2015'), part: t('الرديتر', 'Radiator'), offers: 0, st: 'pending', ago: t('منذ 31 د', '31m ago'), stale: !s.realerted },
    { id: 'P-121', car: t('نيسان باترول 2016', 'Nissan Patrol 2016'), part: t('الصدام الأمامي', 'Front bumper'), offers: 3, st: 'offers', ago: t('منذ 12 د', '12m ago') },
    { id: 'P-118', car: t('هيونداي توسان 2020', 'Hyundai Tucson 2020'), part: t('مرآة جانبية', 'Side mirror'), offers: 4, st: 'confirmed', ago: t('منذ 1 س', '1h ago'), amount: 340 },
    { id: 'P-112', car: t('شفروليه تاهو 2017', 'Chevrolet Tahoe 2017'), part: t('الدينمو', 'Alternator'), offers: 5, st: 'completed', ago: t('منذ 3 س', '3h ago'), amount: 420 },
    { id: 'P-109', car: t('كيا سبورتاج 2019', 'Kia Sportage 2019'), part: t('مصباح خلفي', 'Tail light'), offers: 2, st: 'refunded', ago: t('منذ 5 س', '5h ago'), amount: 210 },
  ];

  const origin = [
    { o: t('ياباني', 'Japanese'), v: 412 }, { o: t('كوري', 'Korean'), v: 236 }, { o: t('أمريكي', 'American'), v: 198 },
    { o: t('أوروبي', 'European'), v: 121 }, { o: t('صيني', 'Chinese'), v: 64 },
  ];

  const ledger = [
    ...(liveDeposit ? [[liveRefunded ? 'refund' : 'deposit', live.id, liveRefunded ? -liveDeposit : liveDeposit, t('الآن', 'now')]] : []),
    ...(liveDeposit && !liveRefunded ? [['fee', live.id, -Math.round(liveDeposit * 0.025 * 100) / 100, t('الآن', 'now')]] : []),
    ['deposit', 'P-118', 51, '14:02'], ['fee', 'P-118', -1.28, '14:02'], ['refund', 'P-109', -31.5, '11:40'], ['deposit', 'P-112', 63, '09:15'], ['fee', 'P-112', -1.58, '09:15'],
  ];
  const ledgerMeta = {
    deposit: [t('عربون', 'Deposit'), Receipt, 'text-emerald-700 bg-emerald-50'],
    refund: [t('استرداد', 'Refund'), RotateCcw, 'text-zinc-600 bg-zinc-100'],
    fee: [t('رسوم بوابة', 'Gateway fee'), CreditCard, 'text-sky-700 bg-sky-50'],
  };
  const held = 2340 + (live?.status === 'confirmed' ? liveDeposit : 0);
  const pendingRefunds = 412.5 + (liveRefunded ? liveDeposit : 0);

  const tip = {
    contentStyle: { borderRadius: 12, border: '1px solid rgba(0,0,0,.06)', boxShadow: '0 10px 30px -12px rgba(0,0,0,.25)', fontFamily: 'Inter, IBM Plex Sans Arabic', fontSize: 12, direction: rtl ? 'rtl' : 'ltr' },
  };

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="flex-1 overflow-y-auto bg-cream text-ink">
      <AnimatePresence>
        {s.adminToast && (
          <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-ink text-white rounded-xl px-4 py-2.5 text-[13px] font-semibold shadow-xl flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />{s.adminToast.msg}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="max-w-[1400px] mx-auto px-8 py-7">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[13px] text-black/45">{t('لوحة الإدارة · الدوحة', 'Admin · Doha')}</div>
            <h1 className="text-[26px] font-bold mt-0.5">{{ overview: t('نظرة عامة على السوق', 'Marketplace overview'), requests: t('الطلبات', 'Requests'), customers: t('العملاء', 'Customers'), workshops: t('الورش', 'Workshops'), offers: t('العروض', 'Offers'), complaints: t('الشكاوى', 'Complaints'), accounts: t('حسابات الإدارة والإشعارات', 'Admin accounts & notifications'), activity: t('سجل الأنشطة', 'Activity log') }[s.admin.tab]}</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-bold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 rounded-full px-3 py-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{t('مباشر', 'Live')}</span>
          </div>
        </div>

        <AdminNav />
        {s.admin.tab !== 'overview' ? <AdminScreen /> : (<>
        {/* KPIs */}
        <div className="mt-6 grid grid-cols-3 xl:grid-cols-9 gap-3">
          {kpis.map(([I, label, v, delta, good, sub], i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="p-4 h-full">
                <div className="flex items-center justify-between"><I size={16} className="text-black/40" />
                  <span className={`flex items-center text-[11px] font-bold font-[Inter] ${good ? 'text-emerald-700' : 'text-amber-700'}`} dir="ltr">{delta.startsWith('−') ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}{delta}</span>
                </div>
                <div className="mt-3 text-[24px] font-bold font-[Inter] tracking-tight leading-none">{v}</div>
                <div className="mt-1.5 text-[12.5px] font-semibold text-ink/80 leading-snug">{label}</div>
                <div className="text-[11px] text-black/40 mt-0.5">{sub}</div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        <div className="mt-4 grid grid-cols-3 gap-4">
          <Card className="col-span-2">
            <CardHead title={t('الطلبات اليومية مقابل الصفقات المكتملة', 'Daily requests vs completed deals')} sub={t('آخر 30 يوماً', 'Last 30 days')}
              right={<div className="flex gap-4 text-[12px] font-semibold text-black/60">
                <span className="flex items-center gap-1.5"><span className="w-3 h-[3px] rounded" style={{ background: C_REQ }} />{t('الطلبات', 'Requests')}</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-[3px] rounded" style={{ background: C_DEAL }} />{t('صفقات مكتملة', 'Completed deals')}</span>
              </div>} />
            <div className="h-[260px] px-2 pb-3" dir="ltr">
              <ResponsiveContainer>
                <LineChart data={data} margin={{ top: 10, right: 60, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EEE" />
                  <XAxis dataKey="d" tick={{ fontSize: 11, fill: '#999' }} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 11, fill: '#999' }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip {...tip} cursor={{ stroke: '#ccc', strokeDasharray: '3 3' }} formatter={(v, n) => [v, n === 'req' ? t('الطلبات', 'Requests') : t('صفقات مكتملة', 'Completed deals')]} />
                  <Line type="monotone" dataKey="req" stroke={C_REQ} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}>
                    <LabelList dataKey="req" content={(p) => p.index === data.length - 1 ? <text x={p.x + 8} y={p.y + 4} fontSize={11} fontWeight={700} fill="#1A1A1F">{t('الطلبات', 'Requests')} {p.value}</text> : null} />
                  </Line>
                  <Line type="monotone" dataKey="deals" stroke={C_DEAL} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}>
                    <LabelList dataKey="deals" content={(p) => p.index === data.length - 1 ? <text x={p.x + 8} y={p.y + 4} fontSize={11} fontWeight={700} fill="#1A1A1F">{t('صفقات', 'Deals')} {p.value}</text> : null} />
                  </Line>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHead title={t('الطلبات حسب منشأ السيارة', 'Requests by car origin')} sub={t('آخر 30 يوماً', 'Last 30 days')} />
            <div className="h-[260px] px-3 pb-3" dir="ltr">
              <ResponsiveContainer>
                <BarChart data={origin} margin={{ top: 22, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#EEE" />
                  <XAxis dataKey="o" tick={{ fontSize: 12, fill: '#666' }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip {...tip} cursor={{ fill: 'rgba(138,21,56,.06)' }} formatter={(v) => [v, t('طلب', 'requests')]} />
                  <Bar dataKey="v" fill={C_REQ} radius={[4, 4, 0, 0]} maxBarSize={38}>
                    <LabelList dataKey="v" position="top" style={{ fontSize: 11, fontWeight: 700, fill: '#1A1A1F' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Table + decisions */}
        <div className="mt-4 grid grid-cols-3 gap-4">
          <Card className="col-span-2 overflow-hidden">
            <CardHead icon={Table2} title={t('الطلبات', 'Requests')} sub={t('محدّثة لحظياً من التطبيقين', 'Live from both apps')} />
            <table className="w-full text-[13px]">
              <thead><tr className="text-black/45 text-[12px] border-y border-black/5 bg-black/[.015]">
                {[t('الطلب', 'Request'), t('السيارة', 'Car'), t('القطعة', 'Part'), t('العروض', 'Offers'), t('القيمة', 'Value'), t('الحالة', 'Status'), ''].map((h, i) => <th key={i} className="text-start font-semibold px-5 py-2.5">{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <motion.tr layout key={r.id} className={`border-b border-black/5 last:border-0 ${r.stale ? 'bg-amber-50' : r.live ? 'bg-maroon-50/40' : ''}`}>
                    <td className="px-5 py-3 font-[Inter] font-bold">{r.id}{r.live && <span className="ms-2 text-[10px] font-bold text-maroon bg-maroon-50 rounded px-1.5 py-0.5">LIVE</span>}</td>
                    <td className="px-5 py-3">{r.car}</td>
                    <td className="px-5 py-3">{r.part}</td>
                    <td className="px-5 py-3 font-[Inter]">{r.offers}</td>
                    <td className="px-5 py-3 font-[Inter]">{r.amount ? `${fmt(r.amount)}` : '—'}</td>
                    <td className="px-5 py-3">
                      {r.stale
                        ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-bold ring-1 bg-amber-100 text-amber-800 ring-amber-300"><AlertTriangle size={12} />{t('بلا عروض منذ 30 دقيقة', 'No offers for 30 min')}</span>
                        : <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold ring-1 ${statusMap[r.st][1]}`}>{statusMap[r.st][0]}</span>}
                    </td>
                    <td className="px-5 py-3 text-end">
                      {r.stale
                        ? <button onClick={() => { realert(); adminToast(t('تم إعادة تنبيه ورش نيسان المتخصصة لطلب P-124', 'Re-alerted Nissan specialist workshops for P-124')); }} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[12px] font-bold"><BellRing size={13} />{t('إعادة تنبيه الورش', 'Re-alert workshops')}</button>
                        : <span className="text-[11.5px] text-black/40">{r.ago}</span>}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <CardHead icon={Clock} title={t('قرارات معلّقة', 'Pending decisions')} sub={t('تحتاج تدخل الفريق', 'Need team action')} right={<span className="text-[11px] font-bold bg-red-50 text-red-700 rounded-full px-2 py-1">1 {t('متأخر', 'overdue')}</span>} />
            <div className="px-4 pb-4 space-y-2.5">
              <AnimatePresence initial={false}>
                {s.ws.deal?.pickupReported && live?.status === 'confirmed' && (
                  <motion.div key="pick" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><PickupDecision compact /></motion.div>
                )}
                {s.cancellations.map((c) => (
                  <motion.div key={'x' + c.id + c.at} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl p-3 bg-amber-50 ring-1 ring-amber-200">
                    <div className="flex items-center justify-between text-[11px]"><span className="font-[Inter] font-bold text-amber-800">{c.id}</span><span className="text-amber-700">{t('تنبيه إلغاء', 'Cancellation alert')}</span></div>
                    <div className="mt-1 text-[13px] font-semibold text-amber-950 leading-snug">{{ noshow: t('ألغت الورشة الحجز لعدم حضور العميل', 'Workshop cancelled — customer no-show'), workshop: t('ألغت الورشة الصفقة', 'Workshop cancelled the deal'), customer: t('ألغى العميل الصفقة', 'Customer cancelled the deal'), admin: t('ألغت الإدارة الصفقة', 'Admin cancelled the deal') }[c.by]} · {L(c.reason)}</div>
                  </motion.div>
                ))}
                {s.complaints.filter((c) => c.st !== 'closed').map((c) => (
                  <motion.div key={c.id} onClick={() => adminTab('complaints')} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl p-3 bg-maroon-50 ring-1 ring-maroon/20 cursor-pointer hover:ring-maroon/40">
                    <div className="flex items-center justify-between text-[11px]"><span className="font-[Inter] font-bold text-maroon">{c.id} · {c.reqId}</span><span className="text-maroon/70">{t('شكوى جديدة', 'New complaint')}</span></div>
                    <div className="mt-1 text-[13px] font-semibold leading-snug">{L(c.reason)}</div>
                    {c.text && <div className="mt-0.5 text-[12px] text-black/55">«{c.text}»</div>}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div className="rounded-xl p-3 bg-red-50 ring-1 ring-red-200">
                <div className="flex items-center justify-between"><span className="text-[11px] font-[Inter] font-bold text-red-700">P-103 · {t('متأخر 6 ساعات', '6h overdue')}</span><AlertTriangle size={14} className="text-red-600" /></div>
                <div className="mt-1 text-[13px] font-semibold text-red-900 leading-snug">{t('الورشة أبلغت أن العميل استلم القطعة — بانتظار التأكيد', 'Workshop reports customer picked up the part — awaiting confirmation')}</div>
                <div className="mt-2 flex gap-2"><button onClick={() => adminToast(t('تم تأكيد الاستلام وإغلاق P-103', 'Pickup confirmed, P-103 closed'))} className="h-7 px-3 rounded-lg bg-red-600 text-white text-[11.5px] font-bold">{t('تأكيد', 'Confirm')}</button><button className="h-7 px-3 rounded-lg bg-white ring-1 ring-red-200 text-red-700 text-[11.5px] font-bold">{t('اتصال بالعميل', 'Call customer')}</button></div>
              </div>
              {s.admin.workshops.filter((w) => w.status === 'pending' || w.newDoc).map((w) => (
                <button key={w.id} onClick={() => adminTab('workshops')} className="block w-full text-start rounded-xl p-3 ring-1 ring-black/5 hover:ring-black/15">
                  <div className="flex items-center justify-between text-[11px]"><span className="font-[Inter] font-bold text-black/45">{w.id}</span><span className="text-black/45">{w.status === 'pending' ? t('ورشة جديدة', 'New workshop') : t('مستند جديد', 'New document')}</span></div>
                  <div className="mt-0.5 text-[13px] font-semibold">{w.status === 'pending' ? t('ورشة جديدة بانتظار الموافقة', 'New workshop awaiting approval') : t('سجل تجاري مجدّد بانتظار المراجعة', 'Renewed CR awaiting review')} · {w[s.lang]}</div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Finance + Settings */}
        <div className="mt-4 grid grid-cols-3 gap-4 pb-10">
          <Card className="col-span-2">
            <CardHead icon={Wallet} title={t('المالية', 'Finance')} sub={t('العربونات تُحتجز حتى إتمام الصفقة', 'Deposits are held until the deal completes')} />
            <div className="px-5 grid grid-cols-3 gap-3">
              {[[t('عربونات معلّقة', 'Held deposits'), held, 'from-maroon to-[#5A0D24] text-white'], [t('استردادات معلّقة', 'Pending refunds'), pendingRefunds, 'from-white to-white ring-1 ring-black/10'], [t('صافي الإيراد', 'Net revenue'), 19870 + (live?.status === 'completed' ? liveDeposit : 0), 'from-emerald-600 to-emerald-800 text-white']].map(([l, v, c], i) => (
                <motion.div key={l} layout className={`rounded-2xl p-4 bg-gradient-to-br ${c}`}>
                  <div className="text-[12px] opacity-75 font-semibold">{l}</div>
                  <motion.div key={v} initial={{ scale: 1.1 }} animate={{ scale: 1 }} className="mt-1 text-[24px] font-[Inter] font-bold">{fmt2(v)} <span className="text-[12px] opacity-70">{t('ر.ق', 'QAR')}</span></motion.div>
                </motion.div>
              ))}
            </div>
            <div className="px-5 py-4">
              <div className="flex items-center justify-between mb-2"><div className="text-[12.5px] font-bold text-black/55">{t('سجل المعاملات', 'Transactions ledger')}</div>
                <button onClick={() => exportCSV('carvo-ledger', [t('النوع', 'Type'), t('المرجع', 'Reference'), t('المبلغ', 'Amount'), t('الوقت', 'Time')], ledger.map(([type, id, amt, time]) => [ledgerMeta[type][0], id, amt, time]))} className="h-7 px-2.5 rounded-lg bg-emerald-700 text-white text-[11.5px] font-bold flex items-center gap-1"><Table2 size={12} />{t('تصدير إكسل', 'Export to Excel')}</button></div>
              <div className="divide-y divide-black/5 ring-1 ring-black/5 rounded-xl overflow-hidden">
                <AnimatePresence initial={false}>
                  {ledger.map(([type, id, amt, time], i) => {
                    const [l, I, c] = ledgerMeta[type];
                    return (
                      <motion.div key={type + id + i} layout initial={{ opacity: 0, backgroundColor: '#FBF0F3' }} animate={{ opacity: 1, backgroundColor: '#ffffff' }} transition={{ duration: 1 }} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
                        <span className={`w-7 h-7 rounded-lg grid place-items-center ${c}`}><I size={14} /></span>
                        <span className="w-24 font-semibold">{l}</span>
                        <span className="font-[Inter] text-black/50 flex-1">{id}</span>
                        <span className="text-black/40 text-[12px] w-16">{time}</span>
                        <span className={`font-[Inter] font-bold w-24 text-end ${amt < 0 ? 'text-black/60' : 'text-emerald-700'}`} dir="ltr">{amt > 0 ? '+' : ''}{fmt2(amt)}</span>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </Card>
          <Card>
            <CardHead icon={Settings2} title={t('الإعدادات', 'Settings')} sub={t('كل شيء قابل للتعديل بدون برمجة', 'Everything configurable — no code')} />
            <div className="px-5 pb-5">
              <div className="text-[12.5px] font-bold text-black/55 mb-2">{t('شرائح العمولة', 'Commission tiers')}</div>
              <div className="space-y-2">
                {s.tiers.map((tier, i) => (
                  <div key={i} className="grid grid-cols-[1fr_auto_auto] gap-2 items-center text-[12.5px]">
                    <span className="font-semibold">{i === 0 ? t(`حتى ${tier.upTo}`, `Up to ${tier.upTo}`) : tier.upTo ? <span dir="ltr">{s.tiers[i - 1].upTo}–{tier.upTo}</span> : t(`أكثر من ${s.tiers[i - 1].upTo}`, `Over ${s.tiers[i - 1].upTo}`)}</span>
                    <label className="flex items-center gap-1 bg-cream rounded-lg ring-1 ring-black/10 px-2 h-8"><input value={tier.rate} onChange={(e) => setTier(i, 'rate', e.target.value)} className="w-8 bg-transparent outline-none font-[Inter] font-bold text-center" />%</label>
                    <label className="flex items-center gap-1 bg-cream rounded-lg ring-1 ring-black/10 px-2 h-8 text-black/50">{t('حد أدنى', 'min')}<input value={tier.min} onChange={(e) => setTier(i, 'min', e.target.value)} className="w-9 bg-transparent outline-none font-[Inter] font-bold text-center text-ink" /></label>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[11.5px] text-black/45">{t('مثال: 1000 ريال ← عمولة', 'Example: QAR 1000 → commission')} <b className="font-[Inter] text-ink">{fmt2(commission(1000, s.tiers))}</b> · {t('تنعكس فوراً على تطبيق الورشة', 'applies instantly in the workshop app')}</div>
              <div className="text-[12.5px] font-bold text-black/55 mt-5 mb-2">{t('المؤقتات', 'Timers')}</div>
              <div className="space-y-2">
                {[['offerHours', t('صلاحية العرض', 'Offer validity'), t('ساعة', 'h')], ['showUpHours', t('مهلة الحضور', 'Pickup window'), t('ساعة', 'h')], ['autoCancelDays', t('الإلغاء التلقائي', 'Auto-cancel'), t('أيام', 'days')]].map(([k, l, u]) => (
                  <div key={k} className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold">{l}</span>
                    <label className="flex items-center gap-1.5 bg-cream rounded-lg ring-1 ring-black/10 px-2 h-8"><input value={s.timersCfg[k]} onChange={(e) => setTimerCfg(k, e.target.value)} className="w-9 bg-transparent outline-none font-[Inter] font-bold text-center" /><span className="text-black/50">{u}</span></label>
                  </div>
                ))}
              </div>
              <div className="text-[12.5px] font-bold text-black/55 mt-5 mb-2">{t('الورش الجديدة', 'New workshops')}</div>
              <button onClick={() => setManualApproval(!s.admin.manualApproval)} className="w-full flex items-center justify-between gap-3 text-[12.5px] text-start">
                <span><span className="font-semibold block">{t('الموافقة اليدوية على الورش الجديدة', 'Manual approval of new workshops')}</span><span className="text-[11px] text-black/45">{s.admin.manualApproval ? t('الورشة الجديدة «قيد المراجعة» حتى توافق الإدارة', 'New workshops stay “Under review” until approved') : t('الورشة الجديدة تنشط فور التسجيل', 'New workshops go live on sign-up')}</span></span>
                <span className={`shrink-0 w-10 h-6 rounded-full p-0.5 transition ${s.admin.manualApproval ? 'bg-maroon' : 'bg-black/20'}`}><span className={`block w-5 h-5 rounded-full bg-white shadow transition ${s.admin.manualApproval ? (rtl ? '-translate-x-4' : 'translate-x-4') : ''}`} /></span>
              </button>
              <button onClick={() => adminToast(t('تم حفظ الإعدادات ✓', 'Settings saved ✓'))} className="mt-5 w-full h-10 rounded-xl bg-ink text-white text-[13px] font-bold">{t('حفظ التغييرات', 'Save changes')}</button>
            </div>
          </Card>
        </div>
        </>)}
      </div>
      <AdminDrawer />
    </div>
  );
}
