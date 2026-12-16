import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Download, X, StickyNote, Check, Lock, ShieldAlert, Ban, RotateCcw, FileText, BadgeCheck, UserPlus, Users, Store,
  ClipboardList, Tag, MessageSquareWarning, History, LayoutDashboard, CalendarRange, KeyRound,
} from 'lucide-react';
import {
  useStore, adminTab, openDrawer, closeDrawer, addNote, setAccountStatus, acceptNewCr, replyComplaint, toggleBox, createAccount,
  toggleAccountActive, custName, adminResolvePickup, ADMIN_USER, dealAmounts,
} from '../lib/store';
import { CUSTOMER, fmt, tx, MAKES } from '../lib/data';
import {
  ACCOUNT_STATUS, MOCK_REQUESTS, MOCK_OFFERS, OFFER_STATUS, CANCEL_REASONS, COMPLAINT_STATUS, NOTIF_GROUPS, SPECIALTIES,
} from './adminData';

// ------------------------------------------------------------------
// helpers
// ------------------------------------------------------------------
export function useA() {
  const s = useStore();
  return { s, t: (ar, en) => (s.lang === 'ar' ? ar : en), L: (o) => tx(o, s.lang), rtl: s.lang === 'ar' };
}
const iso = (x) => `\u2066${x}\u2069`;
const fmtAt = (at) => iso(new Date(at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
const fmtDay = (at) => iso(new Date(at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }));
const WS_KEY = { noor: 'W-012', gulf: 'W-018', wakra: 'W-023', sailiya: 'W-031' };

// Excel export: UTF-8 CSV with BOM so Arabic opens correctly in Excel
export function exportCSV(name, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/[\u2066\u2069]/g, '').replace(/"/g, '""')}"`;
  const csv = '﻿' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}

// spec 7.2 period filter: 7 / 30 / 90 (default) days, or a custom from–to range
export function usePeriod() {
  const [p, setP] = useState({ k: 90, from: '', to: '' });
  const inP = (at) => {
    if (p.k === 'custom') {
      const f = p.from ? new Date(p.from).getTime() : -Infinity;
      const t2 = p.to ? new Date(p.to).getTime() + 86400000 - 1 : Infinity;
      return at >= f && at <= t2;
    }
    return at >= Date.now() - p.k * 86400000;
  };
  return [p, setP, inP];
}
export function PeriodFilter({ p, setP }) {
  const { t } = useA();
  return (
    <div className="flex items-center gap-2">
      <div className="flex bg-white ring-1 ring-black/10 rounded-xl p-1 text-[12.5px] font-semibold">
        {[[7, t('آخر 7 أيام', 'Last 7 days')], [30, t('آخر 30 يوماً', 'Last 30 days')], [90, t('آخر 90 يوماً', 'Last 90 days')], ['custom', t('فترة محددة', 'Custom range')]].map(([k, l]) => (
          <button key={k} onClick={() => setP((x) => ({ ...x, k }))} className={`px-3 py-1.5 rounded-lg flex items-center gap-1 ${p.k === k ? 'bg-ink text-white' : 'text-black/50 hover:text-ink'}`}>{k === 'custom' && <CalendarRange size={13} />}{l}</button>
        ))}
      </div>
      {p.k === 'custom' && (
        <div className="flex items-center gap-1.5 text-[12px] text-black/55" dir="ltr">
          <input type="date" value={p.from} onChange={(e) => setP((x) => ({ ...x, from: e.target.value }))} className="h-9 rounded-lg bg-white ring-1 ring-black/10 px-2 font-[Inter]" />
          <span>→</span>
          <input type="date" value={p.to} onChange={(e) => setP((x) => ({ ...x, to: e.target.value }))} className="h-9 rounded-lg bg-white ring-1 ring-black/10 px-2 font-[Inter]" />
        </div>
      )}
    </div>
  );
}
const SearchBox = ({ value, onChange, placeholder }) => (
  <div className="relative w-72">
    <Search size={15} className="absolute top-1/2 -translate-y-1/2 start-3 text-black/35" />
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full h-10 rounded-xl bg-white ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none ps-9 pe-3 text-[13px]" />
  </div>
);
const Select = ({ value, onChange, options }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-xl bg-white ring-1 ring-black/10 px-2.5 text-[12.5px] font-semibold outline-none">
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);
const ExportBtn = ({ onClick }) => {
  const { t } = useA();
  return <button onClick={onClick} className="h-10 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[12.5px] font-bold flex items-center gap-1.5"><Download size={14} />{t('تصدير إكسل', 'Export to Excel')}</button>;
};
const Pill = ({ c, children }) => <span className={`inline-block px-2.5 py-1 rounded-full text-[11.5px] font-bold ring-1 whitespace-nowrap ${c}`}>{children}</span>;
const Th = ({ children }) => <th className="text-start font-semibold px-4 py-2.5 whitespace-nowrap">{children}</th>;
const Td = ({ children, className = '' }) => <td className={`px-4 py-2.5 ${className}`}>{children}</td>;
const Panel = ({ children, className = '' }) => <div className={`bg-white rounded-2xl ring-1 ring-black/5 shadow-[0_8px_24px_-18px_rgba(0,0,0,.25)] ${className}`}>{children}</div>;
const Empty = () => { const { t } = useA(); return <tr><td colSpan={20} className="text-center text-black/40 py-10 text-[13px]">{t('لا نتائج لهذه الفلاتر', 'No results for these filters')}</td></tr>; };

// ------------------------------------------------------------------
// live data merged with mocks
// ------------------------------------------------------------------
const REQ_STATUS = {
  pending: ['بانتظار العروض', 'Awaiting offers', 'bg-amber-50 text-amber-700 ring-amber-200'],
  offers: ['وصلت عروض', 'Offers in', 'bg-sky-50 text-sky-700 ring-sky-200'],
  confirmed: ['صفقة مؤكدة', 'Confirmed', 'bg-maroon-50 text-maroon ring-maroon/20'],
  completed: ['مكتملة', 'Completed', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
  refunded: ['ملغاة بعد الدفع', 'Cancelled after payment', 'bg-zinc-100 text-zinc-600 ring-zinc-200'],
  cancelled: ['ملغاة بعد الدفع', 'Cancelled after payment', 'bg-zinc-100 text-zinc-600 ring-zinc-200'],
  cancelled_free: ['ملغى قبل الدفع', 'Cancelled before payment', 'bg-zinc-100 text-zinc-500 ring-zinc-200'],
  closed: ['مغلق بلا شراء', 'Closed, no purchase', 'bg-zinc-100 text-zinc-500 ring-zinc-200'],
};
export const reqStatusLabel = (st, t) => [t(REQ_STATUS[st]?.[0], REQ_STATUS[st]?.[1]), REQ_STATUS[st]?.[2]];
const liveReason = (r) => {
  if (r.status === 'refunded') return r.cancelReason?.id || 'beforego';
  if (r.status === 'cancelled') return r.cancelBy === 'noshow' ? 'noshow' : r.cancelBy === 'workshop' ? 'ws' : null;
  return null;
};
export function useRequests() {
  const { s } = useA();
  return useMemo(() => {
    const r = s.request;
    const live = r ? [{
      id: r.id, car: r.car, part: r.part, cust: custName(s), phone: CUSTOMER.phone, live: true,
      ws: s.cust.selectedId ? WS_KEY[s.offers.find((o) => o.id === s.cust.selectedId)?.ws] : null,
      offers: s.offers.length, st: r.status === 'pending' && s.offers.length ? 'offers' : r.status, reason: liveReason(r),
      at: r.createdAt, amount: s.cust.selectedId ? dealAmounts(s).price : null,
    }] : [];
    return [...live, ...MOCK_REQUESTS.map((m) => ({ ...m, stale: m.stale && !s.realerted }))];
  }, [s.request, s.offers, s.cust.selectedId, s.cust.regName, s.realerted]);
}
function liveCancelRows(s) {
  return s.cancellations.map((c) => ({ at: c.at, req: c.id, ws: c.ws, cust: c.cust, by: c.by, reason: c.reason, afterMin: c.afterMin }));
}
export function useWorkshops() {
  const { s } = useA();
  return s.admin.workshops.map((w) => (w.live ? { ...w, cancels: [...liveCancelRows(s), ...w.cancels] } : w));
}
export function useCustomers() {
  const { s } = useA();
  return s.admin.customers.map((c) => (c.live ? { ...c, name: custName(s), cancels: liveCancelRows(s), deals: s.request?.status === 'completed' ? 1 : 0, last: Date.now() } : c));
}
export function useComplaints() {
  const { s } = useA();
  return [...s.complaints.map((c) => ({ st: 'new', from: custName(s), ...c })), ...s.admin.complaints];
}

// ------------------------------------------------------------------
// Nav
// ------------------------------------------------------------------
export function AdminNav() {
  const { s, t } = useA();
  const pendingWs = s.admin.workshops.filter((w) => w.status === 'pending' || w.newDoc).length;
  const newComplaints = s.complaints.filter((c) => !c.st || c.st === 'new').length + s.admin.complaints.filter((c) => c.st === 'new').length;
  const tabs = [
    ['overview', t('نظرة عامة', 'Overview'), LayoutDashboard],
    ['requests', t('الطلبات', 'Requests'), ClipboardList],
    ['customers', t('العملاء', 'Customers'), Users],
    ['workshops', t('الورش', 'Workshops'), Store, pendingWs],
    ['offers', t('العروض', 'Offers'), Tag],
    ['complaints', t('الشكاوى', 'Complaints'), MessageSquareWarning, newComplaints],
    ['accounts', t('حسابات الإدارة', 'Admin accounts'), KeyRound],
    ['activity', t('سجل الأنشطة', 'Activity log'), History],
  ];
  return (
    <div className="mt-5 flex flex-wrap gap-1 bg-white ring-1 ring-black/5 rounded-2xl p-1.5">
      {tabs.map(([id, l, I, badge]) => (
        <button key={id} onClick={() => adminTab(id)} className={`relative h-9 px-3.5 rounded-xl text-[13px] font-bold flex items-center gap-1.5 transition ${s.admin.tab === id ? 'bg-ink text-white' : 'text-black/55 hover:bg-black/5'}`}>
          <I size={15} />{l}{badge > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-maroon text-white text-[10.5px] grid place-items-center font-[Inter]">{badge}</span>}
        </button>
      ))}
    </div>
  );
}

export function AdminScreen() {
  const { s } = useA();
  const C = { requests: RequestsScreen, customers: CustomersScreen, workshops: WorkshopsScreen, offers: OffersScreen, complaints: ComplaintsScreen, accounts: AccountsScreen, activity: ActivityScreen }[s.admin.tab];
  return C ? <div className="mt-4 pb-10"><C /></div> : null;
}

const Toolbar = ({ children }) => <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-black/5">{children}</div>;
const Count = ({ n }) => { const { t } = useA(); return <span className="ms-auto text-[12px] text-black/45">{n} {t('سجل', 'records')}</span>; };

// ------------------------------------------------------------------
// Requests (7.2): search by id / customer name / phone; filters status, cancel reason, workshop, customer, period
// ------------------------------------------------------------------
function RequestsScreen() {
  const { s, t, L } = useA();
  const all = useRequests();
  const wsList = useWorkshops();
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [why, setWhy] = useState('all');
  const [ws, setWsF] = useState('all');
  const [cu, setCu] = useState('all');
  const [p, setP, inP] = usePeriod();
  const wsName = (id) => wsList.find((w) => w.id === id)?.[s.lang] || '—';
  const custs = [...new Set(all.map((r) => r.cust))];
  const rows = all.filter((r) => inP(r.at)
    && (!q || [r.id, r.cust, r.phone].some((v) => v?.toLowerCase().replace(/\s/g, '').includes(q.toLowerCase().replace(/\s/g, ''))))
    && (st === 'all' || (st === 'after' ? ['refunded', 'cancelled'].includes(r.st) : r.st === st))
    && (why === 'all' || r.reason === why) && (ws === 'all' || r.ws === ws) && (cu === 'all' || r.cust === cu));
  return (
    <Panel className="overflow-hidden">
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder={t('رقم الطلب أو اسم العميل أو رقمه', 'Request no., customer name or phone')} />
        <Select value={st} onChange={setSt} options={[['all', t('كل الحالات', 'All statuses')], ...['pending', 'offers', 'confirmed', 'completed'].map((k) => [k, reqStatusLabel(k, t)[0]]), ['after', t('ملغاة بعد الدفع', 'Cancelled after payment')], ['cancelled_free', reqStatusLabel('cancelled_free', t)[0]], ['closed', reqStatusLabel('closed', t)[0]]]} />
        <Select value={why} onChange={setWhy} options={[['all', t('كل أسباب الإلغاء', 'All cancel reasons')], ...Object.entries(CANCEL_REASONS).map(([k, v]) => [k, L(v)])]} />
        <Select value={ws} onChange={setWsF} options={[['all', t('كل الورش', 'All workshops')], ...wsList.map((w) => [w.id, w[s.lang]])]} />
        <Select value={cu} onChange={setCu} options={[['all', t('كل العملاء', 'All customers')], ...custs.map((c) => [c, c])]} />
        <PeriodFilter p={p} setP={setP} />
        <Count n={rows.length} />
        <ExportBtn onClick={() => exportCSV('carvo-requests', [t('الطلب', 'Request'), t('التاريخ', 'Date'), t('العميل', 'Customer'), t('الجوال', 'Phone'), t('السيارة', 'Car'), t('القطعة', 'Part'), t('الورشة', 'Workshop'), t('العروض', 'Offers'), t('القيمة', 'Value'), t('الحالة', 'Status'), t('سبب الإلغاء', 'Cancel reason')],
          rows.map((r) => [r.id, fmtAt(r.at), r.cust, r.phone, L(r.car), L(r.part), r.ws ? wsName(r.ws) : '', r.offers, r.amount ?? '', reqStatusLabel(r.st, t)[0], r.reason ? L(CANCEL_REASONS[r.reason]) : '']))} />
      </Toolbar>
      <table className="w-full text-[13px]">
        <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('الطلب', 'Request')}</Th><Th>{t('التاريخ', 'Date')}</Th><Th>{t('العميل', 'Customer')}</Th><Th>{t('السيارة والقطعة', 'Car & part')}</Th><Th>{t('الورشة', 'Workshop')}</Th><Th>{t('العروض', 'Offers')}</Th><Th>{t('القيمة', 'Value')}</Th><Th>{t('الحالة', 'Status')}</Th><Th /></tr></thead>
        <tbody>
          {rows.length === 0 && <Empty />}
          {rows.map((r) => {
            const [l, c] = reqStatusLabel(r.st, t);
            return (
              <tr key={r.id} onClick={() => openDrawer('req', r.id)} className={`border-b border-black/5 last:border-0 cursor-pointer hover:bg-black/[.02] ${r.stale ? 'bg-orange-50' : r.live ? 'bg-maroon-50/40' : ''}`}>
                <Td className="font-[Inter] font-bold">{r.id}{r.live && <span className="ms-2 text-[10px] font-bold text-maroon bg-maroon-50 rounded px-1.5 py-0.5">LIVE</span>}</Td>
                <Td className="text-black/50 font-[Inter] text-[12px] whitespace-nowrap">{fmtAt(r.at)}</Td>
                <Td><div className="font-semibold">{r.cust}</div><div className="text-[11.5px] text-black/45 font-[Inter]" dir="ltr">{r.phone}</div></Td>
                <Td><div>{L(r.part)}</div><div className="text-[11.5px] text-black/45">{L(r.car)}</div></Td>
                <Td className="text-[12.5px]">{r.ws ? wsName(r.ws) : '—'}</Td>
                <Td className="font-[Inter]">{r.offers}</Td>
                <Td className="font-[Inter]">{r.amount ? fmt(r.amount) : '—'}</Td>
                <Td><Pill c={r.stale ? 'bg-orange-100 text-orange-800 ring-orange-300' : c}>{r.stale ? t('بلا عروض منذ 30 دقيقة', 'No offers for 30 min') : l}</Pill>{r.reason && <div className="mt-1 text-[11px] text-black/45">{L(CANCEL_REASONS[r.reason])}</div>}</Td>
                <Td className="text-end text-[12px] text-maroon font-bold">{(s.admin.notes[`req:${r.id}`] || []).length > 0 && <StickyNote size={13} className="inline me-1" />}{t('فتح', 'Open')}</Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Panel>
  );
}

// ------------------------------------------------------------------
// Customers (7.2): joined, last activity, cancellations by period (sortable), search name / phone
// ------------------------------------------------------------------
function CustomersScreen() {
  const { t, L } = useA();
  const all = useCustomers();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('last');
  const [p, setP, inP] = usePeriod();
  const rows = all.filter((c) => !q || [c.name, c.phone].some((v) => v.toLowerCase().replace(/\s/g, '').includes(q.toLowerCase().replace(/\s/g, ''))))
    .map((c) => ({ ...c, nCancel: c.cancels.filter((x) => inP(x.at)).length }))
    .sort((a, b) => (sort === 'cancels' ? b.nCancel - a.nCancel : sort === 'joined' ? b.joined - a.joined : b.last - a.last));
  return (
    <Panel className="overflow-hidden">
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder={t('الاسم أو رقم الجوال', 'Name or phone')} />
        <Select value={sort} onChange={setSort} options={[['last', t('ترتيب: آخر نشاط', 'Sort: last activity')], ['joined', t('ترتيب: تاريخ التسجيل', 'Sort: joined')], ['cancels', t('ترتيب: الإلغاءات', 'Sort: cancellations')]]} />
        <PeriodFilter p={p} setP={setP} />
        <Count n={rows.length} />
        <ExportBtn onClick={() => exportCSV('carvo-customers', [t('الرقم', 'ID'), t('الاسم', 'Name'), t('الجوال', 'Phone'), t('البريد', 'Email'), t('اللغة', 'Language'), t('الحالة', 'Status'), t('تاريخ التسجيل', 'Joined'), t('آخر نشاط', 'Last activity'), t('الصفقات', 'Deals'), t('الإلغاءات (الفترة)', 'Cancellations (period)')],
          rows.map((c) => [c.id, c.name, c.phone, c.email, c.lang, L(ACCOUNT_STATUS[c.status]), fmtDay(c.joined), fmtAt(c.last), c.deals, c.nCancel]))} />
      </Toolbar>
      <table className="w-full text-[13px]">
        <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('العميل', 'Customer')}</Th><Th>{t('الجوال', 'Phone')}</Th><Th>{t('تاريخ التسجيل', 'Joined')}</Th><Th>{t('آخر نشاط', 'Last activity')}</Th><Th>{t('الصفقات', 'Deals')}</Th><Th>{t('الإلغاءات', 'Cancellations')}</Th><Th>{t('الحالة', 'Status')}</Th><Th /></tr></thead>
        <tbody>
          {rows.length === 0 && <Empty />}
          {rows.map((c) => (
            <tr key={c.id} onClick={() => openDrawer('cust', c.id)} className={`border-b border-black/5 last:border-0 cursor-pointer hover:bg-black/[.02] ${c.live ? 'bg-maroon-50/40' : ''}`}>
              <Td><div className="font-semibold">{c.name}{c.live && <span className="ms-2 text-[10px] font-bold text-maroon bg-maroon-50 rounded px-1.5 py-0.5">LIVE</span>}</div><div className="text-[11px] text-black/40 font-[Inter]">{c.id}</div></Td>
              <Td className="font-[Inter] text-[12.5px]"><span dir="ltr">{c.phone}</span></Td>
              <Td className="font-[Inter] text-[12px] text-black/55">{fmtDay(c.joined)}</Td>
              <Td className="font-[Inter] text-[12px] text-black/55">{fmtAt(c.last)}</Td>
              <Td className="font-[Inter]">{c.deals}</Td>
              <Td><span className={`font-[Inter] font-bold ${c.nCancel >= 2 ? 'text-red-600' : c.nCancel ? 'text-amber-700' : 'text-black/40'}`}>{c.nCancel}</span></Td>
              <Td><Pill c={ACCOUNT_STATUS[c.status].c}>{L(ACCOUNT_STATUS[c.status])}</Pill></Td>
              <Td className="text-end text-[12px] text-maroon font-bold">{t('فتح', 'Open')}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

// ------------------------------------------------------------------
// Workshops (7.2): status, joined, last activity, cancellations by period, «جديدة» and «مستند جديد» flags
// ------------------------------------------------------------------
function WorkshopsScreen() {
  const { s, t, L } = useA();
  const all = useWorkshops();
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [p, setP, inP] = usePeriod();
  const rows = all.filter((w) => (st === 'all' || (st === 'review' ? w.status === 'pending' || w.newDoc : w.status === st))
    && (!q || [w.ar, w.en, w.phone, w.cr, w.id].some((v) => v?.toLowerCase().includes(q.toLowerCase()))))
    .map((w) => ({ ...w, nCancel: w.cancels.filter((x) => inP(x.at)).length }));
  const review = all.filter((w) => w.status === 'pending' || w.newDoc);
  return (
    <div className="space-y-4">
      {review.length > 0 && (
        <Panel className="p-4">
          <div className="flex items-center gap-2 font-bold text-[14px]"><ShieldAlert size={17} className="text-amber-600" />{t('بانتظار المراجعة', 'Awaiting review')} <span className="text-[12px] text-black/45 font-semibold">· {s.admin.manualApproval ? t('الموافقة اليدوية مفعّلة', 'Manual approval is on') : t('الموافقة اليدوية مقفلة — الورش الجديدة تنشط فوراً', 'Manual approval is off — new workshops go live immediately')}</span></div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {review.map((w) => (
              <div key={w.id} className="rounded-xl ring-1 ring-amber-200 bg-amber-50/60 p-3">
                <div className="flex items-center justify-between text-[11px]"><span className="font-[Inter] font-bold text-black/50">{w.id}</span>{w.status === 'pending' ? <Pill c="bg-amber-100 text-amber-800 ring-amber-300">{t('ورشة جديدة بانتظار الموافقة', 'New workshop awaiting approval')}</Pill> : <Pill c="bg-sky-50 text-sky-700 ring-sky-200">{t('مستند جديد', 'New document')}</Pill>}</div>
                <div className="mt-1.5 font-bold">{w[s.lang]}</div>
                <div className="text-[12px] text-black/55">{t('السجل', 'CR')} <span className="font-[Inter]">{w.cr}</span> · {t('ينتهي', 'expires')} <span className="font-[Inter]">{iso(w.crExpiry)}</span></div>
                <div className="mt-2.5 flex gap-2">
                  {w.status === 'pending'
                    ? <button onClick={() => setAccountStatus('ws', w.id, 'active')} className="h-8 px-3 rounded-lg bg-emerald-700 text-white text-[12px] font-bold flex items-center gap-1"><Check size={13} />{t('الموافقة على الورشة', 'Approve workshop')}</button>
                    : <button onClick={() => acceptNewCr(w.id)} className="h-8 px-3 rounded-lg bg-emerald-700 text-white text-[12px] font-bold flex items-center gap-1"><BadgeCheck size={13} />{t('قبول السجل الجديد', 'Accept new CR')}</button>}
                  <button onClick={() => openDrawer('ws', w.id)} className="h-8 px-3 rounded-lg bg-white ring-1 ring-black/10 text-[12px] font-bold">{t('مراجعة', 'Review')}</button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Panel className="overflow-hidden">
        <Toolbar>
          <SearchBox value={q} onChange={setQ} placeholder={t('اسم الورشة أو الجوال أو السجل', 'Workshop name, phone or CR')} />
          <Select value={st} onChange={setSt} options={[['all', t('كل الحالات', 'All statuses')], ['review', t('بانتظار المراجعة', 'Awaiting review')], ...Object.entries(ACCOUNT_STATUS).map(([k, v]) => [k, L(v)])]} />
          <PeriodFilter p={p} setP={setP} />
          <Count n={rows.length} />
          <ExportBtn onClick={() => exportCSV('carvo-workshops', [t('الرقم', 'ID'), t('الورشة', 'Workshop'), t('المسؤول', 'Owner'), t('الجوال', 'Phone'), t('السجل', 'CR'), t('انتهاء السجل', 'CR expiry'), t('التخصصات', 'Specialties'), t('الحالة', 'Status'), t('تاريخ الانضمام', 'Joined'), t('آخر نشاط', 'Last activity'), t('الإلغاءات (الفترة)', 'Cancellations (period)')],
            rows.map((w) => [w.id, w[s.lang], w.owner, w.phone, w.cr, w.crExpiry, w.specialties.map((x) => L(SPECIALTIES.find((sp) => sp.id === x))).join(' / '), L(ACCOUNT_STATUS[w.status]), fmtDay(w.joined), fmtAt(w.last), w.nCancel]))} />
        </Toolbar>
        <table className="w-full text-[13px]">
          <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('الورشة', 'Workshop')}</Th><Th>{t('التخصصات', 'Specialties')}</Th><Th>{t('السجل التجاري', 'CR')}</Th><Th>{t('تاريخ الانضمام', 'Joined')}</Th><Th>{t('آخر نشاط', 'Last activity')}</Th><Th>{t('الإلغاءات', 'Cancellations')}</Th><Th>{t('الحالة', 'Status')}</Th><Th /></tr></thead>
          <tbody>
            {rows.length === 0 && <Empty />}
            {rows.map((w) => (
              <tr key={w.id} onClick={() => openDrawer('ws', w.id)} className={`border-b border-black/5 last:border-0 cursor-pointer hover:bg-black/[.02] ${w.registered ? 'bg-maroon-50/40' : ''}`}>
                <Td><div className="font-semibold flex items-center gap-1.5 flex-wrap">{w[s.lang]}{w.isNew && <span className="text-[10px] font-bold text-amber-800 bg-amber-100 rounded px-1.5 py-0.5">{t('جديدة', 'New')}</span>}{w.newDoc && <span className="text-[10px] font-bold text-sky-800 bg-sky-100 rounded px-1.5 py-0.5">{t('مستند جديد', 'New document')}</span>}</div><div className="text-[11px] text-black/40 font-[Inter]">{w.id} · {w.owner}</div></Td>
                <Td className="text-[12px]">{w.specialties.map((x) => L(SPECIALTIES.find((sp) => sp.id === x))).join('، ')}</Td>
                <Td className="font-[Inter] text-[12px]">{w.cr}<div className={`text-[11px] ${new Date(w.crExpiry) - Date.now() < 30 * 86400000 ? 'text-red-600 font-bold' : 'text-black/40'}`}>{t('ينتهي', 'exp.')} {iso(w.crExpiry)}</div></Td>
                <Td className="font-[Inter] text-[12px] text-black/55">{fmtDay(w.joined)}</Td>
                <Td className="font-[Inter] text-[12px] text-black/55">{fmtAt(w.last)}</Td>
                <Td><span className={`font-[Inter] font-bold ${w.nCancel >= 2 ? 'text-red-600' : w.nCancel ? 'text-amber-700' : 'text-black/40'}`}>{w.nCancel}</span></Td>
                <Td><Pill c={ACCOUNT_STATUS[w.status].c}>{L(ACCOUNT_STATUS[w.status])}</Pill></Td>
                <Td className="text-end text-[12px] text-maroon font-bold">{t('فتح', 'Open')}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

// ------------------------------------------------------------------
// Offers
// ------------------------------------------------------------------
function OffersScreen() {
  const { s, t, L } = useA();
  const wsList = useWorkshops();
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [p, setP, inP] = usePeriod();
  const r = s.request;
  const liveSt = (o) => {
    if (!r) return 'active';
    const mine = o.id === s.cust.selectedId;
    if (['confirmed', 'completed'].includes(r.status)) return mine ? 'paid' : 'closed';
    if (['refunded', 'cancelled'].includes(r.status)) return mine ? 'cancelled' : 'closed';
    if (r.status === 'cancelled_free') return 'closed';
    return 'active';
  };
  const all = [...s.offers.map((o) => ({ id: o.id, req: r?.id, ws: WS_KEY[o.ws], price: o.price, st: liveSt(o), at: o.arrivedAt, live: true })), ...MOCK_OFFERS];
  const wsName = (id) => wsList.find((w) => w.id === id)?.[s.lang] || id;
  const rows = all.filter((o) => inP(o.at) && (st === 'all' || o.st === st) && (!q || [o.id, o.req, wsName(o.ws)].some((v) => v?.toLowerCase().includes(q.toLowerCase()))));
  const stC = { active: 'bg-sky-50 text-sky-700 ring-sky-200', paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200', closed: 'bg-zinc-100 text-zinc-600 ring-zinc-200', cancelled: 'bg-red-50 text-red-700 ring-red-200', expired: 'bg-zinc-100 text-zinc-500 ring-zinc-200', withdrawn: 'bg-amber-50 text-amber-700 ring-amber-200' };
  return (
    <Panel className="overflow-hidden">
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder={t('رقم العرض أو الطلب أو الورشة', 'Offer, request or workshop')} />
        <Select value={st} onChange={setSt} options={[['all', t('كل الحالات', 'All statuses')], ...Object.entries(OFFER_STATUS).map(([k, v]) => [k, L(v)])]} />
        <PeriodFilter p={p} setP={setP} />
        <Count n={rows.length} />
        <ExportBtn onClick={() => exportCSV('carvo-offers', [t('العرض', 'Offer'), t('الطلب', 'Request'), t('الورشة', 'Workshop'), t('السعر', 'Price'), t('الحالة', 'Status'), t('التاريخ', 'Date')], rows.map((o) => [o.id, o.req, wsName(o.ws), o.price, L(OFFER_STATUS[o.st]), fmtAt(o.at)]))} />
      </Toolbar>
      <table className="w-full text-[13px]">
        <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('العرض', 'Offer')}</Th><Th>{t('الطلب', 'Request')}</Th><Th>{t('الورشة', 'Workshop')}</Th><Th>{t('السعر', 'Price')}</Th><Th>{t('التاريخ', 'Date')}</Th><Th>{t('الحالة', 'Status')}</Th></tr></thead>
        <tbody>
          {rows.length === 0 && <Empty />}
          {rows.map((o) => (
            <tr key={o.id} className={`border-b border-black/5 last:border-0 ${o.live ? 'bg-maroon-50/40' : ''}`}>
              <Td className="font-[Inter] font-bold">{o.id}</Td>
              <Td><button onClick={() => openDrawer('req', o.req)} className="font-[Inter] text-maroon font-bold hover:underline">{o.req}</button></Td>
              <Td className="text-[12.5px]">{wsName(o.ws)}</Td>
              <Td className="font-[Inter]">{fmt(o.price)}</Td>
              <Td className="font-[Inter] text-[12px] text-black/55">{fmtAt(o.at)}</Td>
              <Td><Pill c={stC[o.st]}>{L(OFFER_STATUS[o.st])}</Pill>{o.withdrawReason && <div className="mt-1 text-[11px] text-black/45">{t('سبب السحب:', 'Withdrawn:')} {o.withdrawReason}</div>}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

// ------------------------------------------------------------------
// Complaints: linked to the request, with status and reply
// ------------------------------------------------------------------
function ComplaintsScreen() {
  const { t, L } = useA();
  const all = useComplaints();
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [p, setP, inP] = usePeriod();
  const [draft, setDraft] = useState({});
  const rows = all.filter((c) => inP(c.at) && (st === 'all' || c.st === st) && (!q || [c.id, c.reqId, c.from].some((v) => v?.toLowerCase().includes(q.toLowerCase()))));
  return (
    <Panel className="overflow-hidden">
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder={t('رقم الشكوى أو الطلب أو المرسل', 'Complaint, request or sender')} />
        <Select value={st} onChange={setSt} options={[['all', t('كل الحالات', 'All statuses')], ...Object.entries(COMPLAINT_STATUS).map(([k, v]) => [k, L(v)])]} />
        <PeriodFilter p={p} setP={setP} />
        <Count n={rows.length} />
        <ExportBtn onClick={() => exportCSV('carvo-complaints', [t('الشكوى', 'Complaint'), t('الطلب', 'Request'), t('المرسل', 'From'), t('السبب', 'Reason'), t('التفاصيل', 'Details'), t('الحالة', 'Status'), t('الرد', 'Reply'), t('من رد', 'Replied by'), t('التاريخ', 'Date')],
          rows.map((c) => [c.id, c.reqId, c.from, L(c.reason), c.text, L(COMPLAINT_STATUS[c.st]), c.reply || '', c.replyBy || '', fmtAt(c.at)]))} />
      </Toolbar>
      <div className="divide-y divide-black/5">
        {rows.length === 0 && <div className="text-center text-black/40 py-10 text-[13px]">{t('لا نتائج لهذه الفلاتر', 'No results for these filters')}</div>}
        {rows.map((c) => (
          <div key={c.id} className="p-4 grid grid-cols-[1fr_380px] gap-6">
            <div>
              <div className="flex items-center gap-2 text-[12px]"><span className="font-[Inter] font-bold">{c.id}</span>·<button onClick={() => openDrawer('req', c.reqId)} className="font-[Inter] font-bold text-maroon hover:underline">{c.reqId}</button>·<span className="text-black/45 font-[Inter]">{fmtAt(c.at)}</span><Pill c={COMPLAINT_STATUS[c.st].c}>{L(COMPLAINT_STATUS[c.st])}</Pill>{c.auto && <span className="text-[11px] text-black/45">{t('تلقائية من سبب الرفض', 'auto, from rejection reason')}</span>}</div>
              <div className="mt-1.5 font-bold text-[14px]">{L(c.reason)}</div>
              <div className="text-[12.5px] text-black/55">{t('من', 'From')}: {c.from}</div>
              {c.text && <div className="mt-1.5 text-[13px] bg-black/[.03] rounded-lg px-3 py-2">«{c.text}»</div>}
            </div>
            <div>
              {c.st === 'closed' ? (
                <div className="text-[12.5px] bg-emerald-50 ring-1 ring-emerald-200 rounded-xl p-3"><div className="font-bold text-emerald-800 mb-0.5">{t('الرد', 'Reply')} · {c.replyBy}</div>{c.reply}</div>
              ) : (
                <>
                  <textarea value={draft[c.id] || ''} onChange={(e) => setDraft((d) => ({ ...d, [c.id]: e.target.value }))} rows={2} placeholder={t('اكتب الرد على العميل…', 'Write the reply to the customer…')} className="w-full rounded-xl ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none p-2.5 text-[12.5px] resize-none" />
                  <button disabled={!draft[c.id]?.trim()} onClick={() => { replyComplaint(c.id, draft[c.id]); setDraft((d) => ({ ...d, [c.id]: '' })); }} className="mt-1.5 h-8 px-3 rounded-lg bg-ink text-white text-[12px] font-bold disabled:opacity-40">{t('رد وإغلاق الشكوى', 'Reply & close')}</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------
// Admin accounts (2.2) with the three notification boxes
// ------------------------------------------------------------------
function AccountsScreen() {
  const { s, t, L } = useA();
  const [f, setF] = useState({ name: '', phone: '', email: '' });
  const accs = s.admin.accounts;
  const me = accs.find((a) => a.name === ADMIN_USER);
  return (
    <div className="grid grid-cols-[1fr_340px] gap-4">
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-black/5 flex items-center gap-2"><KeyRound size={16} className="text-maroon" /><div className="font-bold">{t('حسابات الإدارة', 'Admin accounts')}</div><span className="text-[12px] text-black/45">· {t('كل حساب بصلاحية كاملة · التحقق بخطوتين عند كل دخول', 'Every account has full access · 2-step verification on every login')}</span></div>
        <table className="w-full text-[13px]">
          <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('الحساب', 'Account')}</Th><Th>{t('التواصل', 'Contact')}</Th>{NOTIF_GROUPS.map((g) => <Th key={g.id}>{L(g)}</Th>)}<Th>{t('الحالة', 'Status')}</Th><Th /></tr></thead>
          <tbody>
            {accs.map((a) => (
              <tr key={a.id} className={`border-b border-black/5 last:border-0 ${a.status !== 'active' ? 'opacity-55' : ''}`}>
                <Td><div className="font-bold">{a.name}</div><div className="text-[11.5px] text-black/45">{L(a.role)}</div></Td>
                <Td className="text-[12px]"><div className="font-[Inter]" dir="ltr">{a.phone}</div><div className="text-black/45 font-[Inter]">{a.email}</div></Td>
                {NOTIF_GROUPS.map((g) => {
                  const locked = a.gm && g.id === 'late';
                  const on = a.boxes[g.id];
                  return (
                    <Td key={g.id}>
                      <button disabled={a.status !== 'active'} onClick={() => toggleBox(a.id, g.id)} title={locked ? t('مفعّل ومقفل دائماً للمدير العام', 'Always on and locked for the GM') : ''}
                        className={`w-6 h-6 rounded-md grid place-items-center ring-2 ${on ? 'bg-maroon ring-maroon text-white' : 'ring-black/20 bg-white'} ${locked ? 'opacity-70 cursor-not-allowed' : ''}`}>
                        {locked ? <Lock size={12} /> : on && <Check size={14} strokeWidth={3} />}
                      </button>
                    </Td>
                  );
                })}
                <Td><Pill c={ACCOUNT_STATUS[a.status].c}>{L(ACCOUNT_STATUS[a.status])}</Pill></Td>
                <Td className="text-end">{!a.gm && me?.gm && <button onClick={() => toggleAccountActive(a.id)} className="h-8 px-3 rounded-lg ring-1 ring-black/10 text-[12px] font-bold">{a.status === 'active' ? t('إيقاف', 'Suspend') : t('إعادة تفعيل', 'Reactivate')}</button>}</Td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 py-3 text-[11.5px] text-black/50 bg-black/[.015] border-t border-black/5 leading-relaxed">
          {t('المربعات تحدد من يستلم الإشعار فقط ولا تغيّر الصلاحيات. لا يقبل النظام إزالة آخر مستلم من أي مجموعة، ولا إيقاف حساب هو المستلم الوحيد في مجموعة قبل تعيين بديل. وكل تعديل يُسجَّل في سجل الأنشطة.', 'Boxes only decide who receives notifications — they do not change permissions. The last recipient of a group cannot be removed, and the sole recipient cannot be suspended before a replacement is set. Every change is logged.')}
        </div>
      </Panel>
      <Panel className="p-4 h-fit">
        <div className="flex items-center gap-2 font-bold"><UserPlus size={16} className="text-maroon" />{t('حساب إدارة جديد', 'New admin account')}</div>
        <div className="text-[11.5px] text-black/45 mt-0.5">{t('للمدير العام وحده · لكل شريك حساب شخصي مستقل', 'General manager only · one personal account per partner')}</div>
        {[['name', t('الاسم', 'Name'), 'text'], ['phone', t('رقم الجوال', 'Mobile number'), 'tel'], ['email', t('البريد الإلكتروني', 'Email'), 'email']].map(([k, l, type]) => (
          <div key={k} className="mt-3"><div className="text-[12px] font-bold mb-1">{l}</div>
            <input type={type} dir={k === 'name' ? undefined : 'ltr'} value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} className="w-full h-10 rounded-xl ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none px-3 text-[13px]" /></div>
        ))}
        <button disabled={!me?.gm || !f.name.trim() || f.phone.replace(/\D/g, '').length < 8} onClick={() => createAccount(f) && setF({ name: '', phone: '', email: '' })} className="mt-4 w-full h-10 rounded-xl bg-ink text-white text-[13px] font-bold disabled:opacity-40">{t('إنشاء الحساب', 'Create account')}</button>
        <div className="mt-2 text-[11px] text-black/40">{t(`أنت داخل كـ: ${ADMIN_USER} (المدير العام)`, `Signed in as: ${ADMIN_USER} (general manager)`)}</div>
      </Panel>
    </div>
  );
}

// ------------------------------------------------------------------
// Activity log (9.2): time, user, action, old → new — never edited or deleted
// ------------------------------------------------------------------
function ActivityScreen() {
  const { s, t } = useA();
  const [q, setQ] = useState('');
  const [who, setWho] = useState('all');
  const [p, setP, inP] = usePeriod();
  const users = [...new Set(s.activity.map((a) => a.by))];
  const rows = s.activity.filter((a) => inP(a.at) && (who === 'all' || a.by === who) && (!q || (a.ar + a.en).toLowerCase().includes(q.toLowerCase())));
  return (
    <Panel className="overflow-hidden">
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder={t('ابحث في الأنشطة (رقم طلب، ورشة…)', 'Search activity (request no., workshop…)')} />
        <Select value={who} onChange={setWho} options={[['all', t('كل المستخدمين', 'All users')], ...users.map((u) => [u, u])]} />
        <PeriodFilter p={p} setP={setP} />
        <Count n={rows.length} />
        <ExportBtn onClick={() => exportCSV('carvo-activity-log', [t('الوقت', 'Time'), t('المستخدم', 'User'), t('الإجراء', 'Action'), t('القيمة القديمة', 'Old value'), t('القيمة الجديدة', 'New value')], rows.map((a) => [fmtAt(a.at), a.by, t(a.ar, a.en), a.from || '', a.to || '']))} />
      </Toolbar>
      <table className="w-full text-[13px]">
        <thead><tr className="text-black/45 text-[12px] border-b border-black/5 bg-black/[.015]"><Th>{t('الوقت', 'Time')}</Th><Th>{t('المستخدم', 'User')}</Th><Th>{t('الإجراء', 'Action')}</Th><Th>{t('القيمة القديمة ← الجديدة', 'Old → new')}</Th></tr></thead>
        <tbody>
          {rows.length === 0 && <Empty />}
          {rows.map((a, i) => (
            <motion.tr key={a.at + a.ar + i} initial={i === 0 && Date.now() - a.at < 3000 ? { backgroundColor: '#FBF0F3' } : false} animate={{ backgroundColor: '#ffffff' }} transition={{ duration: 1.2 }} className="border-b border-black/5 last:border-0">
              <Td className="font-[Inter] text-[12px] text-black/55 whitespace-nowrap">{fmtAt(a.at)}</Td>
              <Td className="font-semibold whitespace-nowrap">{a.by}</Td>
              <Td>{t(a.ar, a.en)}</Td>
              <Td className="text-[12px]">{a.from || a.to ? <span className="whitespace-nowrap"><span className="text-black/45 line-through">{a.from}</span> ← <b>{a.to}</b></span> : <span className="text-black/30">—</span>}</Td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-2.5 text-[11.5px] text-black/45 bg-black/[.015] border-t border-black/5 flex items-center gap-1.5"><Lock size={12} />{t('السجل لا يُحذف ولا يُعدَّل من أي حساب', 'The log cannot be edited or deleted by any account')}</div>
    </Panel>
  );
}

// ------------------------------------------------------------------
// Detail drawer: request / customer / workshop — with internal notes and the cancellations section
// ------------------------------------------------------------------
function Notes({ k }) {
  const { s, t } = useA();
  const [v, setV] = useState('');
  const notes = s.admin.notes[k] || [];
  return (
    <div className="mt-5">
      <div className="flex items-center gap-1.5 font-bold text-[13.5px]"><StickyNote size={15} className="text-amber-600" />{t('ملاحظات داخلية', 'Internal notes')}<span className="text-[11px] font-semibold text-black/40">· {t('لا تُعدَّل ولا تُحذف', 'cannot be edited or deleted')}</span></div>
      <textarea value={v} onChange={(e) => setV(e.target.value)} rows={2} placeholder={t('اكتب ملاحظة للفريق…', 'Write a note for the team…')} className="mt-2 w-full rounded-xl ring-1 ring-black/10 focus:ring-2 focus:ring-maroon outline-none p-2.5 text-[12.5px] resize-none" />
      <button disabled={!v.trim()} onClick={() => { addNote(k, v); setV(''); }} className="mt-1 h-8 px-3 rounded-lg bg-ink text-white text-[12px] font-bold disabled:opacity-40">{t('إضافة ملاحظة', 'Add note')}</button>
      <div className="mt-3 space-y-2">
        {notes.map((n, i) => (
          <div key={i} className="rounded-xl bg-amber-50/70 ring-1 ring-amber-200/70 px-3 py-2 text-[12.5px]">
            <div className="text-[11px] text-black/45"><b className="text-ink">{n.by}</b> · <span className="font-[Inter]">{fmtAt(n.at)}</span></div>
            <div className="mt-0.5 whitespace-pre-wrap">{n.text}</div>
          </div>
        ))}
        {notes.length === 0 && <div className="text-[12px] text-black/35">{t('لا توجد ملاحظات بعد', 'No notes yet')}</div>}
      </div>
    </div>
  );
}
function CancelTable({ rows, other }) {
  const { t, L } = useA();
  const byL = { customer: t('العميل', 'Customer'), workshop: t('الورشة', 'Workshop'), noshow: t('الورشة (لم يحضر)', 'Workshop (no-show)'), admin: t('الإدارة', 'Admin') };
  return (
    <div className="mt-5">
      <div className="font-bold text-[13.5px] flex items-center gap-1.5"><Ban size={15} className="text-red-500" />{t('الإلغاءات', 'Cancellations')} <span className="text-[12px] text-black/40 font-[Inter]">({rows.length})</span></div>
      <table className="mt-2 w-full text-[12px] ring-1 ring-black/5 rounded-xl overflow-hidden">
        <thead><tr className="bg-black/[.03] text-black/50"><th className="text-start px-2.5 py-1.5">{t('التاريخ والوقت', 'Date & time')}</th><th className="text-start px-2.5 py-1.5">{t('الطلب', 'Request')}</th><th className="text-start px-2.5 py-1.5">{other === 'ws' ? t('الورشة', 'Workshop') : t('العميل', 'Customer')}</th><th className="text-start px-2.5 py-1.5">{t('من ألغى', 'By')}</th><th className="text-start px-2.5 py-1.5">{t('السبب', 'Reason')}</th><th className="text-start px-2.5 py-1.5">{t('بعد الدفع', 'After payment')}</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={6} className="text-center text-black/35 py-3">{t('لا توجد إلغاءات', 'No cancellations')}</td></tr>}
          {rows.map((c, i) => (
            <tr key={i} className="border-t border-black/5">
              <td className="px-2.5 py-1.5 font-[Inter] whitespace-nowrap">{fmtAt(c.at)}</td>
              <td className="px-2.5 py-1.5 font-[Inter] font-bold">{c.req}</td>
              <td className="px-2.5 py-1.5">{other === 'ws' ? c.ws : c.cust}</td>
              <td className="px-2.5 py-1.5">{byL[c.by] || c.by}</td>
              <td className="px-2.5 py-1.5">{L(c.reason)}</td>
              <td className="px-2.5 py-1.5 whitespace-nowrap">{c.afterMin == null ? '—' : c.afterMin < 60 ? t(`بعد ${c.afterMin} دقيقة`, `after ${c.afterMin} min`) : t(`بعد ${Math.round(c.afterMin / 60)} ساعة`, `after ${Math.round(c.afterMin / 60)} h`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function StatusActions({ kind, item }) {
  const { t } = useA();
  const [why, setWhy] = useState('');
  const [err, setErr] = useState(false);
  const go = (status) => {
    if ((status === 'suspended' || status === 'banned') && !why.trim()) { setErr(true); return; }
    if (setAccountStatus(kind, item.id, status, why)) { setWhy(''); setErr(false); }
  };
  return (
    <div className="mt-5 rounded-xl ring-1 ring-black/10 p-3">
      <div className="font-bold text-[13px]">{t('حالة الحساب', 'Account status')}</div>
      {item.statusReason && <div className="mt-1 text-[12px] text-black/55">{t('السبب الحالي:', 'Current reason:')} {item.statusReason}</div>}
      {item.status === 'pending' ? (
        <button onClick={() => go('active')} className="mt-2 h-9 px-3 rounded-lg bg-emerald-700 text-white text-[12.5px] font-bold flex items-center gap-1.5"><Check size={14} />{t('الموافقة على الورشة', 'Approve workshop')}</button>
      ) : item.status === 'active' ? (
        <>
          <input value={why} onChange={(e) => { setWhy(e.target.value); setErr(false); }} placeholder={t('سبب الإيقاف أو الحظر (إلزامي)', 'Reason for suspension or ban (required)')} className={`mt-2 w-full h-9 rounded-lg ring-1 outline-none px-2.5 text-[12.5px] ${err ? 'ring-red-300' : 'ring-black/10 focus:ring-maroon'}`} />
          <div className="mt-2 flex gap-2">
            <button onClick={() => go('suspended')} className="h-9 px-3 rounded-lg bg-amber-600 text-white text-[12.5px] font-bold flex items-center gap-1.5"><ShieldAlert size={14} />{t('إيقاف', 'Suspend')}</button>
            <button onClick={() => go('banned')} className="h-9 px-3 rounded-lg bg-red-600 text-white text-[12.5px] font-bold flex items-center gap-1.5"><Ban size={14} />{t('حظر', 'Ban')}</button>
          </div>
          <div className="mt-1.5 text-[11px] text-black/45">{kind === 'ws' ? t('عند الإيقاف أو الحظر تُسحب عروض الورشة غير المدفوعة، وتتابع الإدارة صفقاتها المدفوعة', 'Suspending or banning withdraws unpaid offers; admin follows up paid deals') : t('العميل الموقوف لا ينشئ طلباً جديداً ويكمل صفقاته المدفوعة', 'A suspended customer cannot create new requests but completes paid deals')}</div>
        </>
      ) : (
        <button onClick={() => go('active')} className="mt-2 h-9 px-3 rounded-lg bg-ink text-white text-[12.5px] font-bold flex items-center gap-1.5"><RotateCcw size={14} />{t('إعادة تفعيل', 'Reactivate')}</button>
      )}
    </div>
  );
}

export function AdminDrawer() {
  const { s, t, L } = useA();
  const d = s.admin.drawer;
  const reqs = useRequests();
  const wsList = useWorkshops();
  const custs = useCustomers();
  const item = !d ? null : d.type === 'req' ? reqs.find((r) => r.id === d.id) : d.type === 'ws' ? wsList.find((w) => w.id === d.id) : custs.find((c) => c.id === d.id);
  const KV = ({ k, v }) => <div className="flex justify-between gap-3 py-1.5 border-b border-black/5 text-[12.5px]"><span className="text-black/50">{k}</span><span className="font-semibold text-end">{v}</span></div>;
  return (
    <AnimatePresence>
      {d && item && (
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30" onClick={closeDrawer} />
          <motion.div initial={{ x: s.lang === 'ar' ? -480 : 480 }} animate={{ x: 0 }} exit={{ x: s.lang === 'ar' ? -480 : 480 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="absolute inset-y-0 end-0 w-[480px] bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur px-5 py-4 border-b border-black/5 flex items-center gap-3 z-10">
              <div className="flex-1 min-w-0">
                <div className="text-[11.5px] text-black/45 font-[Inter]">{d.type === 'req' ? t('طلب', 'Request') : d.type === 'ws' ? t('ورشة', 'Workshop') : t('عميل', 'Customer')} · {item.id}</div>
                <div className="font-bold text-[16px] truncate">{d.type === 'req' ? `${L(item.part)} · ${L(item.car)}` : d.type === 'ws' ? item[s.lang] : item.name}</div>
              </div>
              <button onClick={closeDrawer} className="w-9 h-9 rounded-full bg-black/5 grid place-items-center"><X size={17} /></button>
            </div>
            <div className="px-5 pb-8 pt-3">
              {d.type === 'req' && (
                <>
                  <KV k={t('الحالة', 'Status')} v={<Pill c={reqStatusLabel(item.st, t)[1]}>{reqStatusLabel(item.st, t)[0]}</Pill>} />
                  {item.reason && <KV k={t('سبب الإلغاء', 'Cancel reason')} v={L(CANCEL_REASONS[item.reason])} />}
                  <KV k={t('العميل', 'Customer')} v={<>{item.cust} · <span className="font-[Inter]" dir="ltr">{item.phone}</span></>} />
                  <KV k={t('الورشة', 'Workshop')} v={item.ws ? wsList.find((w) => w.id === item.ws)?.[s.lang] : '—'} />
                  <KV k={t('العروض', 'Offers')} v={<span className="font-[Inter]">{item.offers}</span>} />
                  <KV k={t('القيمة', 'Value')} v={item.amount ? <span className="font-[Inter]">{fmt(item.amount)}</span> : '—'} />
                  <KV k={t('التاريخ', 'Date')} v={<span className="font-[Inter]">{fmtAt(item.at)}</span>} />
                  {item.live && <PickupDecision />}
                  <Notes k={`req:${item.id}`} />
                </>
              )}
              {d.type === 'cust' && (
                <>
                  <KV k={t('الحالة', 'Status')} v={<Pill c={ACCOUNT_STATUS[item.status].c}>{L(ACCOUNT_STATUS[item.status])}</Pill>} />
                  <KV k={t('الجوال', 'Phone')} v={<span className="font-[Inter]" dir="ltr">{item.phone}</span>} />
                  <KV k={t('البريد', 'Email')} v={item.email || '—'} />
                  <KV k={t('اللغة', 'Language')} v={item.lang === 'ar' ? 'العربية' : 'English'} />
                  <KV k={t('تاريخ التسجيل', 'Joined')} v={<span className="font-[Inter]">{fmtDay(item.joined)}</span>} />
                  <KV k={t('الصفقات المكتملة', 'Completed deals')} v={<span className="font-[Inter]">{item.deals}</span>} />
                  {item.consents && <KV k={t('الموافقات', 'Consents')} v={<span className="text-[11.5px]">{t('الشروط والخصوصية', 'Terms & privacy')} ✓{item.consents.wa ? ` · ${t('واتساب', 'WhatsApp')} ✓` : ''} · <span className="font-[Inter]">{fmtAt(item.consents.at)}</span></span>} />}
                  <CancelTable rows={item.cancels} other="ws" />
                  <div className="mt-1 text-[11px] text-black/40">{t('لا يظهر عدد الإلغاءات للعميل نفسه', 'The customer never sees their own cancellation count')}</div>
                  <StatusActions kind="cust" item={item} />
                  <Notes k={`cust:${item.id}`} />
                </>
              )}
              {d.type === 'ws' && (
                <>
                  <KV k={t('الحالة', 'Status')} v={<Pill c={ACCOUNT_STATUS[item.status].c}>{L(ACCOUNT_STATUS[item.status])}</Pill>} />
                  <KV k={t('المسؤول', 'Owner')} v={item.owner} />
                  <KV k={t('الجوال', 'Phone')} v={<span className="font-[Inter]" dir="ltr">{item.phone}</span>} />
                  <KV k={t('التخصصات', 'Specialties')} v={item.specialties.map((x) => L(SPECIALTIES.find((sp) => sp.id === x))).join('، ')} />
                  {item.makes?.length > 0 && <KV k={t('الماركات', 'Makes')} v={item.makes.map((m) => L(MAKES.find((x) => x.id === m))).join('، ')} />}
                  {item.loc && <KV k={t('الموقع', 'Location')} v={<span className="font-[Inter] text-[11.5px]" dir="ltr">{item.loc.lat}, {item.loc.lng}</span>} />}
                  {item.mapsUrl && <KV k={t('رابط الخرائط', 'Maps link')} v={<a href={item.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-maroon underline font-[Inter] text-[11.5px]" dir="ltr">{item.mapsUrl.slice(0, 32)}…</a>} />}
                  <KV k={t('تاريخ الانضمام', 'Joined')} v={<span className="font-[Inter]">{fmtDay(item.joined)}</span>} />
                  <div className="mt-4 rounded-xl ring-1 ring-black/10 p-3">
                    <div className="flex items-center justify-between"><div className="font-bold text-[13px] flex items-center gap-1.5"><FileText size={15} />{t('السجل التجاري', 'Commercial registration')}</div>{item.newDoc && <Pill c="bg-sky-50 text-sky-700 ring-sky-200">{t('مستند جديد', 'New document')}</Pill>}</div>
                    <div className="mt-1.5 text-[12.5px]">{t('رقم', 'No.')} <b className="font-[Inter]">{item.cr}</b> · {t('ينتهي', 'expires')} <b className="font-[Inter]">{iso(item.crExpiry)}</b></div>
                    <div className="mt-2 h-24 rounded-lg bg-gradient-to-br from-[#F1E8D6] to-[#E2D3B4] ring-1 ring-black/5 grid place-items-center text-[11.5px] text-black/45"><span className="flex items-center gap-1.5"><FileText size={15} />CR-{item.cr}.pdf</span></div>
                    {item.newDoc && <><div className="mt-2 text-[11.5px] text-black/55">{t('رفعت الورشة سجلاً جديداً — لا تعود الطلبات إلا بعد القبول', 'The workshop uploaded a renewed CR — requests resume only after acceptance')}</div><button onClick={() => acceptNewCr(item.id)} className="mt-2 h-9 px-3 rounded-lg bg-emerald-700 text-white text-[12.5px] font-bold flex items-center gap-1.5"><BadgeCheck size={14} />{t('قبول السجل الجديد', 'Accept new CR')}</button></>}
                  </div>
                  <StatusActions kind="ws" item={item} />
                  <CancelTable rows={item.cancels} other="cust" />
                  <Notes k={`ws:${item.id}`} />
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Q-18 decision: complete manually or cancel & refund — a written reason is mandatory
export function PickupDecision({ compact }) {
  const { s, t } = useA();
  const [why, setWhy] = useState('');
  const [err, setErr] = useState(false);
  if (!s.ws.deal?.pickupReported || s.request?.status !== 'confirmed') return null;
  const go = (received) => { if (!adminResolvePickup(received, why)) setErr(true); else setWhy(''); };
  return (
    <div className={`${compact ? '' : 'mt-4'} rounded-xl p-3 bg-sky-50 ring-1 ring-sky-200`}>
      <div className="flex items-center justify-between text-[11px]"><span className="font-[Inter] font-bold text-sky-800">{s.request.id} · LIVE</span><span className="text-sky-700">{t('إشعارات التشغيل', 'Operations')}</span></div>
      <div className="mt-1 text-[13px] font-semibold text-sky-950 leading-snug">{t('الورشة ضغطت «العميل استلم القطعة» — اتصل بالعميل للتأكد', 'Workshop pressed “Customer picked up the part” — call the customer to confirm')}</div>
      <input value={why} onChange={(e) => { setWhy(e.target.value); setErr(false); }} placeholder={t('سبب القرار (إلزامي) — مثال: أكد العميل بالهاتف', 'Reason (required) — e.g. customer confirmed by phone')} className={`mt-2 w-full h-8 rounded-lg ring-1 outline-none px-2.5 text-[12px] bg-white ${err ? 'ring-red-300' : 'ring-sky-200 focus:ring-sky-500'}`} />
      <div className="mt-2 flex gap-2 flex-wrap">
        <button onClick={() => go(true)} className="h-7 px-3 rounded-lg bg-sky-700 text-white text-[11.5px] font-bold">{t('استلم — إكمال الصفقة', 'Received — complete')}</button>
        <button onClick={() => go(false)} className="h-7 px-3 rounded-lg bg-white ring-1 ring-red-200 text-red-700 text-[11.5px] font-bold">{t('لم يستلم — إلغاء واسترداد', 'Not received — cancel & refund')}</button>
      </div>
    </div>
  );
}
