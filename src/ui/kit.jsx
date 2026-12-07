import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Signal, Wifi, BatteryFull, CheckCircle2, AlertTriangle, Star, MessageCircle, Bell } from 'lucide-react';
import { useStore, dismissNotif } from '../lib/store';
import { tx } from '../lib/data';

// ---------- i18n ----------
export function useT() {
  const { lang } = useStore();
  return (ar, en) => (lang === 'ar' ? ar : en);
}
export function useTw() {
  const { ws } = useStore();
  return (ar, en, ur) => (ws.lang === 'ar' ? ar : ws.lang === 'ur' ? ur ?? en : en);
}

// ---------- ticking clock ----------
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(h); }, [ms]);
  return now;
}
export function hms(msLeft) {
  const t = Math.max(0, Math.floor(msLeft / 1000));
  const h = String(Math.floor(t / 3600)).padStart(2, '0');
  const m = String(Math.floor((t % 3600) / 60)).padStart(2, '0');
  const s = String(t % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// ---------- Logo ----------
export function LogoMark({ size = 28, color = '#8A1538' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d="M16 2.5l2.2 3.1 3.7-.9.9 3.7 3.6 1.2-1 3.6 2.6 2.8-2.6 2.8 1 3.6-3.6 1.2-.9 3.7-3.7-.9L16 29.5l-2.2-3.1-3.7.9-.9-3.7-3.6-1.2 1-3.6L4 16l2.6-2.8-1-3.6 3.6-1.2.9-3.7 3.7.9L16 2.5z" fill={color} />
      <circle cx="16" cy="16" r="6.2" fill="white" />
      <path d="M12.2 17.4l1.1-2.6c.2-.5.7-.8 1.2-.8h3c.5 0 1 .3 1.2.8l1.1 2.6v1.6h-7.6v-1.6z" fill={color} />
      <circle cx="13.9" cy="19.2" r=".9" fill="white" />
      <circle cx="18.1" cy="19.2" r=".9" fill="white" />
    </svg>
  );
}
export function Logo({ dark = false, size = 'md' }) {
  const big = size === 'lg';
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <LogoMark size={big ? 34 : 26} />
      <span className={`font-[Inter] font-black tracking-[0.14em] ${big ? 'text-2xl' : 'text-[17px]'} ${dark ? 'text-white' : 'text-ink'}`}>CARVO</span>
    </div>
  );
}

// ---------- Phone frame ----------
export function StatusBar({ light = false }) {
  return (
    <div dir="ltr" className={`absolute top-0 inset-x-0 z-40 h-[46px] px-8 flex items-center justify-between text-[14px] font-semibold pointer-events-none ${light ? 'text-white' : 'text-ink'}`}>
      <span className="font-[Inter] w-12">9:41</span>
      <div className="flex items-center gap-1.5"><Signal size={15} strokeWidth={2.5} /><Wifi size={15} strokeWidth={2.5} /><BatteryFull size={20} strokeWidth={2} /></div>
    </div>
  );
}

export function Phone({ who, children, pulse, scale, variant = 'black' }) {
  const W = 390, H = 812;
  const bezel = variant === 'titanium' ? 'from-[#5b5b63] via-[#2a2a30] to-[#4a4a52]' : 'from-[#2a2a30] via-[#0b0b0e] to-[#26262c]';
  return (
    <div style={{ width: W * scale, height: H * scale }} className="relative shrink-0">
      <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left' }} className="absolute top-0 left-0">
        <AnimatePresence>
          {pulse > 0 && (
            <motion.div key={pulse} initial={{ opacity: 0.9, scale: 1 }} animate={{ opacity: 0, scale: 1.07 }} transition={{ duration: 1.2, ease: 'easeOut' }}
              className="absolute inset-0 rounded-[64px] border-[3px] border-maroon/80 shadow-[0_0_60px_rgba(138,21,56,.7)] pointer-events-none" />
          )}
        </AnimatePresence>
        <div className={`absolute inset-0 rounded-[62px] bg-gradient-to-b ${bezel} p-[11px] shadow-[0_50px_100px_-20px_rgba(0,0,0,.8),0_0_0_1.5px_rgba(255,255,255,.08)_inset]`}>
          <div className="relative w-full h-full rounded-[52px] overflow-hidden bg-cream isolate">
            <div className="absolute top-[11px] left-1/2 -translate-x-1/2 w-[118px] h-[34px] rounded-full bg-black z-[60]" />
            {children}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] rounded-full bg-black/80 z-[60] pointer-events-none" />
          </div>
        </div>
        {/* side buttons */}
        <div className="absolute -left-[3px] top-[180px] w-[3px] h-[60px] rounded-l bg-[#2a2a30]" />
        <div className="absolute -left-[3px] top-[255px] w-[3px] h-[60px] rounded-l bg-[#2a2a30]" />
        <div className="absolute -right-[3px] top-[220px] w-[3px] h-[90px] rounded-r bg-[#2a2a30]" />
      </div>
    </div>
  );
}

// ---------- Push notification toast (inside phone) ----------
const TONE = {
  success: { icon: CheckCircle2, cls: 'bg-ok' },
  danger: { icon: AlertTriangle, cls: 'bg-red-600' },
  gold: { icon: Star, cls: 'bg-warn' },
};
export function PhoneToast({ who, lang }) {
  const s = useStore();
  const n = s.notifs[who];
  const tone = n?.kind === 'whatsapp' ? { icon: MessageCircle, cls: 'bg-[#25D366]' } : TONE[n?.tone] || { icon: Bell, cls: 'bg-maroon' };
  const Icon = tone.icon;
  const rtl = lang !== 'en';
  return (
    <div className="absolute top-[52px] inset-x-2.5 z-[55] pointer-events-none">
      <AnimatePresence>
        {n && (
          <motion.button
            key={n.id}
            initial={{ y: -140, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -140, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={() => { n.go?.(); dismissNotif(who); }}
            dir={rtl ? 'rtl' : 'ltr'}
            className="pointer-events-auto w-full text-start rounded-[22px] bg-white/80 backdrop-blur-2xl shadow-[0_18px_40px_-12px_rgba(0,0,0,.35)] ring-1 ring-black/5 p-3 flex gap-3 items-start"
          >
            <div className={`shrink-0 w-10 h-10 rounded-[11px] ${tone.cls} grid place-items-center text-white shadow-inner`}>
              {n.kind === 'whatsapp' ? <Icon size={20} /> : <LogoMark size={26} color="#fff" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-ink truncate">{tx(n.title, lang)}</span>
                <span className="text-[11px] text-black/40 shrink-0">{lang === 'ar' ? 'الآن' : lang === 'ur' ? 'ابھی' : 'now'}</span>
              </div>
              <p className="text-[12.5px] leading-snug text-black/70 mt-0.5 line-clamp-2">{tx(n.body, lang)}</p>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------- Car part illustrations ----------
export function PartArt({ kind = 'headlight', variant = 0, broken = false, className = '' }) {
  const bgs = [['#EEE7E1', '#DCD2C8'], ['#E6E9EE', '#CDD3DC'], ['#ECE6EE', '#D6CCDA'], ['#E4ECE8', '#CBD9D2']];
  const [a, b] = bgs[variant % bgs.length];
  const rot = [0, -8, 6, -3][variant % 4];
  const sc = [1, 1.12, 0.92, 1.05][variant % 4];
  const gid = `g${kind}${variant}${broken ? 'b' : ''}`;
  return (
    <svg viewBox="0 0 200 140" className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <radialGradient id={gid + 'l'} cx=".4" cy=".4" r=".7"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#B9C3CF" /></radialGradient>
      </defs>
      <rect width="200" height="140" fill={`url(#${gid})`} />
      <ellipse cx="100" cy="122" rx="70" ry="8" fill="#000" opacity=".08" />
      <g transform={`translate(100 70) rotate(${rot}) scale(${sc}) translate(-100 -70)`}>
        {kind === 'headlight' && (
          <g>
            <path d="M30 78 Q34 40 82 34 L168 40 Q180 46 172 70 Q160 98 120 102 L50 100 Q28 96 30 78Z" fill="#2B2F36" />
            <path d="M38 76 Q42 46 84 41 L162 46 Q170 51 164 68 Q154 91 118 94 L52 93 Q36 90 38 76Z" fill={`url(#${gid}l)`} />
            <circle cx="78" cy="68" r="17" fill="#E9EEF3" stroke="#8F9AA8" strokeWidth="3" />
            <circle cx="78" cy="68" r="7" fill="#FFF7D6" />
            <circle cx="122" cy="66" r="13" fill="#E9EEF3" stroke="#8F9AA8" strokeWidth="3" />
            <path d="M50 84 L150 78" stroke="#F2B544" strokeWidth="4" strokeLinecap="round" opacity=".9" />
            {broken && <path d="M96 44 L104 60 L94 70 L110 82 L100 94 M104 60 L120 56 M94 70 L80 76" stroke="#1A1A1F" strokeWidth="2" fill="none" />}
          </g>
        )}
        {kind === 'bumper' && (
          <g>
            <path d="M18 60 Q20 40 60 38 L140 38 Q180 40 182 60 L178 92 Q176 102 160 102 L40 102 Q24 102 22 92Z" fill="#3A3F48" />
            <rect x="60" y="62" width="80" height="20" rx="8" fill="#1E2127" />
            <path d="M66 67h68M66 72h68M66 77h68" stroke="#4B515C" strokeWidth="2" />
            <circle cx="40" cy="80" r="8" fill="#E9EEF3" /><circle cx="160" cy="80" r="8" fill="#E9EEF3" />
          </g>
        )}
        {kind === 'mirror' && (
          <g>
            <path d="M50 40 Q120 24 160 50 Q170 80 140 98 Q90 112 56 94 Q36 70 50 40Z" fill="#2E323A" />
            <path d="M60 48 Q118 36 150 56 Q156 80 134 92 Q92 102 64 88 Q50 70 60 48Z" fill={`url(#${gid}l)`} />
            <rect x="24" y="76" width="34" height="14" rx="4" fill="#2E323A" />
          </g>
        )}
        {kind === 'gear' && (
          <g fill="#3A3F48">
            <circle cx="100" cy="70" r="38" />
            {Array.from({ length: 10 }).map((_, i) => <rect key={i} x="94" y="22" width="12" height="16" rx="2" transform={`rotate(${i * 36} 100 70)`} />)}
            <circle cx="100" cy="70" r="16" fill="#D7DDE5" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function Watermark({ id, dense = false }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <div className="absolute -inset-[60%] flex flex-col justify-center gap-6 rotate-[-28deg]" dir="ltr">
        {Array.from({ length: dense ? 9 : 6 }).map((_, r) => (
          <div key={r} className="whitespace-nowrap text-[11px] font-bold tracking-[0.2em] text-white/55 [text-shadow:0_1px_2px_rgba(0,0,0,.35)]" style={{ marginInlineStart: r % 2 ? 40 : 0 }}>
            {Array.from({ length: 8 }).map((_, k) => <span key={k} className="mx-4">CARVO · {id}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Confetti ----------
export function Confetti({ count = 36 }) {
  const colors = ['#8A1538', '#E8A33D', '#1F9D6B', '#ffffff', '#C2486B'];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      {Array.from({ length: count }).map((_, i) => {
        const x = (i * 37) % 100, d = 1.6 + ((i * 13) % 10) / 10, r = (i * 47) % 360;
        return (
          <motion.div key={i} className="absolute top-0 w-2 h-3 rounded-[2px]" style={{ left: `${x}%`, background: colors[i % colors.length] }}
            initial={{ y: -20, rotate: r, opacity: 1 }} animate={{ y: 700, rotate: r + 540, opacity: [1, 1, 0] }} transition={{ duration: d, delay: (i % 8) * 0.05, ease: 'easeIn' }} />
        );
      })}
    </div>
  );
}

export function Toggle({ on, onClick, disabled }) {
  return (
    <button disabled={disabled} onClick={onClick} dir="ltr" className={`relative w-[46px] h-[28px] rounded-full transition-colors ${on ? 'bg-ok' : 'bg-black/15'}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className={`absolute top-[3px] w-[22px] h-[22px] rounded-full bg-white shadow ${on ? 'right-[3px]' : 'left-[3px]'}`} />
    </button>
  );
}

export const Stars = ({ value = 5, size = 12 }) => (
  <span className="inline-flex items-center gap-0.5 text-warn">
    {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={size} fill={i < Math.round(value) ? 'currentColor' : 'none'} strokeWidth={2} />)}
  </span>
);
