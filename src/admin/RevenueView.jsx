import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList } from 'recharts';
import { Calculator, TrendingUp, Store, Wallet, Percent, Sparkles, Info } from 'lucide-react';
import { useStore, setView } from '../lib/store';
import { commission, fmt } from '../lib/data';

const MAROON = '#8A1538';
const GATEWAY_FEE = 0.025; // payment gateway fee on deposits

const SCENARIOS = {
  safe: { ar: 'محافظ', en: 'Conservative', req: 600, conv: 25, price: 280, growth: 6, ws: 40, sub: 0 },
  base: { ar: 'متوقع', en: 'Expected', req: 1500, conv: 35, price: 350, growth: 10, ws: 80, sub: 99 },
  bold: { ar: 'طموح', en: 'Ambitious', req: 4000, conv: 42, price: 420, growth: 14, ws: 200, sub: 149 },
};

const Card = ({ children, className = '' }) => <div className={`bg-white rounded-2xl ring-1 ring-black/5 shadow-[0_8px_24px_-18px_rgba(0,0,0,.25)] ${className}`}>{children}</div>;

function Slider({ label, value, min, max, step = 1, unit, onChange, hint }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold">{label}</span>
        <span className="font-[Inter] font-bold text-[15px]" dir="ltr">{fmt(value)}<span className="text-[11px] text-black/45 ms-1">{unit}</span></span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full h-2 rounded-full appearance-none cursor-pointer accent-[#8A1538]"
        style={{ background: `linear-gradient(to right, ${MAROON} ${pct}%, #E9E4E0 ${pct}%)` }} dir="ltr" />
      {hint && <div className="mt-1 text-[11px] text-black/40">{hint}</div>}
    </div>
  );
}

export default function RevenueView() {
  const s = useStore();
  const t = (ar, en) => (s.lang === 'ar' ? ar : en);
  const rtl = s.lang === 'ar';
  const [sc, setSc] = useState('base');
  const [v, setV] = useState(SCENARIOS.base);
  const up = (k) => (val) => { setV((o) => ({ ...o, [k]: val })); setSc(null); };
  const pick = (k) => { setSc(k); setV(SCENARIOS[k]); };

  const m = useMemo(() => {
    const deals = Math.round(v.req * (v.conv / 100));
    const perDeal = commission(v.price, s.tiers);
    const commGross = deals * perDeal;
    const commNet = commGross * (1 - GATEWAY_FEE);
    const subs = v.ws * v.sub;
    const month = commNet + subs;
    const takeRate = v.price ? (perDeal / v.price) * 100 : 0;
    const proj = Array.from({ length: 12 }, (_, i) => {
      const g = Math.pow(1 + v.growth / 100, i);
      const d = Math.round(deals * g);
      const w = Math.round(v.ws * Math.pow(1 + v.growth / 200, i));
      return { m: i + 1, rev: Math.round(d * perDeal * (1 - GATEWAY_FEE) + w * v.sub), deals: d };
    });
    const year = proj.reduce((a, p) => a + p.rev, 0);
    return { deals, perDeal, commNet, subs, month, takeRate, proj, year };
  }, [v, s.tiers]);

  const tip = { contentStyle: { borderRadius: 12, border: '1px solid rgba(0,0,0,.06)', boxShadow: '0 10px 30px -12px rgba(0,0,0,.25)', fontFamily: 'Inter, IBM Plex Sans Arabic', fontSize: 12, direction: rtl ? 'rtl' : 'ltr' } };
  const QAR = t('ر.ق', 'QAR');

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="flex-1 overflow-y-auto bg-cream text-ink">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[13px] text-black/45">{t('نموذج الربح · السوق القطري', 'Business model · Qatar market')}</div>
            <h1 className="text-[26px] font-bold mt-0.5">{t('كم تكسب CARVO؟', 'How much does CARVO earn?')}</h1>
            <div className="text-[13px] text-black/50 mt-1">{t('حرّك الأرقام وشاهد الإيراد يتغيّر لحظياً', 'Move the numbers and watch revenue update live')}</div>
          </div>
          <div className="flex bg-white ring-1 ring-black/10 rounded-xl p-1 text-[13px] font-bold">
            {Object.entries(SCENARIOS).map(([k, o]) => (
              <button key={k} onClick={() => pick(k)} className={`relative h-9 px-4 rounded-lg transition ${sc === k ? 'text-white' : 'text-black/55 hover:text-ink'}`}>
                {sc === k && <motion.span layoutId="scen" className="absolute inset-0 bg-maroon rounded-lg" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <span className="relative">{t(o.ar, o.en)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* hero numbers */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            [Wallet, t('صافي الإيراد الشهري', 'Net monthly revenue'), m.month, QAR, true],
            [TrendingUp, t('إيراد أول 12 شهراً', 'First 12 months revenue'), m.year, QAR, false],
            [Calculator, t('صفقات مكتملة شهرياً', 'Completed deals / month'), m.deals, t('صفقة', 'deals'), false],
            [Percent, t('عمولة الصفقة الواحدة', 'Commission per deal'), m.perDeal, `${QAR} · ${m.takeRate.toFixed(1)}%`, false],
          ].map(([I, l, val, unit, hero], i) => (
            <Card key={i} className={`p-5 ${hero ? '!bg-gradient-to-br from-maroon to-[#5A0D24] text-white ring-0' : ''}`}>
              <I size={18} className={hero ? 'text-white/70' : 'text-black/40'} />
              <motion.div key={Math.round(val)} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-[30px] font-[Inter] font-bold tracking-tight leading-none" dir="ltr">{fmt(Math.round(val))}</motion.div>
              <div className={`mt-2 text-[13px] font-semibold ${hero ? 'text-white/85' : 'text-ink/80'}`}>{l}</div>
              <div className={`text-[11.5px] ${hero ? 'text-white/55' : 'text-black/40'}`}>{unit}</div>
            </Card>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4 pb-10">
          {/* inputs */}
          <Card className="p-5 space-y-6">
            <div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-xl bg-maroon-50 text-maroon grid place-items-center"><Calculator size={16} /></div><div className="font-bold text-[15px]">{t('الافتراضات', 'Assumptions')}</div></div>
            <Slider label={t('طلبات القطع شهرياً', 'Part requests / month')} value={v.req} min={100} max={10000} step={100} unit={t('طلب', 'req')} onChange={up('req')} />
            <Slider label={t('نسبة التحويل إلى صفقة', 'Request → deal conversion')} value={v.conv} min={10} max={70} unit="%" onChange={up('conv')} />
            <Slider label={t('متوسط سعر القطعة', 'Average part price')} value={v.price} min={100} max={2500} step={10} unit={QAR} onChange={up('price')}
              hint={t('العمولة تُحسب من شرائح لوحة الإدارة', 'Commission uses the admin dashboard tiers')} />
            <Slider label={t('نمو شهري', 'Monthly growth')} value={v.growth} min={0} max={30} unit="%" onChange={up('growth')} />
            <div className="pt-4 border-t border-black/5 space-y-6">
              <div className="flex items-center gap-2 text-[12.5px] font-bold text-black/55"><Store size={14} />{t('اشتراك الورش (اختياري)', 'Workshop subscription (optional)')}</div>
              <Slider label={t('ورش مشتركة', 'Subscribed workshops')} value={v.ws} min={0} max={500} step={5} unit={t('ورشة', 'shops')} onChange={up('ws')} />
              <Slider label={t('رسوم الاشتراك الشهري', 'Monthly subscription fee')} value={v.sub} min={0} max={500} step={1} unit={QAR} onChange={up('sub')}
                hint={v.sub === 0 ? t('صفر = عمولة فقط، بدون اشتراك', '0 = commission only, no subscription') : null} />
            </div>
          </Card>

          {/* projection + breakdown */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <div className="px-5 pt-4 pb-2">
                <div className="font-bold text-[15px]">{t('الإيراد الشهري المتوقع — أول سنة', 'Projected monthly revenue — year one')}</div>
                <div className="text-[12px] text-black/45">{t(`صافي بعد رسوم بوابة الدفع ${GATEWAY_FEE * 100}% · ريال قطري`, `Net of ${GATEWAY_FEE * 100}% payment gateway fee · QAR`)}</div>
              </div>
              <div className="h-[300px] px-2 pb-3" dir="ltr">
                <ResponsiveContainer>
                  <BarChart data={m.proj} margin={{ top: 24, right: 12, left: 4, bottom: 0 }} barCategoryGap="18%">
                    <CartesianGrid vertical={false} stroke="#EEE" />
                    <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#888' }} axisLine={false} tickLine={false} tickFormatter={(x) => t(`ش${x}`, `M${x}`)} />
                    <YAxis tick={{ fontSize: 11, fill: '#999' }} axisLine={false} tickLine={false} width={52} tickFormatter={(x) => (x >= 1000 ? `${Math.round(x / 1000)}k` : x)} />
                    <Tooltip {...tip} cursor={{ fill: 'rgba(138,21,56,.06)' }} labelFormatter={(x) => t(`الشهر ${x}`, `Month ${x}`)}
                      formatter={(val, n, p) => [`${fmt(val)} ${QAR} · ${fmt(p.payload.deals)} ${t('صفقة', 'deals')}`, t('الإيراد', 'Revenue')]} />
                    <Bar dataKey="rev" fill={MAROON} radius={[4, 4, 0, 0]} maxBarSize={40}>
                      <LabelList dataKey="rev" content={(p) => (p.index === 0 || p.index === 11) ? <text x={p.x + p.width / 2} y={p.y - 7} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1A1A1F">{fmt(p.value)}</text> : null} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <div className="font-bold text-[15px] mb-3">{t('من أين يأتي الإيراد؟', 'Where does revenue come from?')}</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl ring-1 ring-black/5 p-4">
                  <div className="text-[12px] text-black/50 font-semibold">{t('عمولة على كل صفقة (العربون)', 'Commission per deal (the deposit)')}</div>
                  <div className="mt-1 text-[22px] font-[Inter] font-bold" dir="ltr">{fmt(Math.round(m.commNet))} <span className="text-[12px] text-black/45">{QAR}</span></div>
                  <div className="text-[11.5px] text-black/45 mt-1">{fmt(m.deals)} {t('صفقة', 'deals')} × {fmt(m.perDeal)} {QAR}</div>
                </div>
                <div className="rounded-xl ring-1 ring-black/5 p-4">
                  <div className="text-[12px] text-black/50 font-semibold">{t('اشتراكات الورش', 'Workshop subscriptions')}</div>
                  <div className="mt-1 text-[22px] font-[Inter] font-bold" dir="ltr">{fmt(m.subs)} <span className="text-[12px] text-black/45">{QAR}</span></div>
                  <div className="text-[11.5px] text-black/45 mt-1">{fmt(v.ws)} {t('ورشة', 'shops')} × {fmt(v.sub)} {QAR}</div>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-maroon-50 p-4 flex gap-3">
                <Sparkles size={18} className="text-maroon shrink-0 mt-0.5" />
                <div className="text-[13px] leading-relaxed text-ink/85">
                  {t('العميل يدفع العربون فقط عبر التطبيق، والباقي نقداً للورشة بعد المعاينة. يعني CARVO تحصل عمولتها مقدماً، بدون مخاطرة تحصيل وبدون مخزون.',
                    'The customer pays only the deposit in-app; the balance goes to the workshop in cash after inspection. CARVO collects its commission upfront — no collection risk, no inventory.')}
                </div>
              </div>
              <button onClick={() => setView('admin')} className="mt-3 text-[12px] text-black/45 hover:text-maroon flex items-center gap-1.5">
                <Info size={13} />{t('عدّل شرائح العمولة من لوحة الإدارة ← الإعدادات', 'Edit commission tiers in Admin → Settings')}
              </button>
              <div className="mt-2 text-[11px] text-black/35">{t('* أرقام توضيحية مبنية على الافتراضات أعلاه، وليست توقعات مالية معتمدة.', '* Illustrative figures based on the assumptions above, not an audited forecast.')}</div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
