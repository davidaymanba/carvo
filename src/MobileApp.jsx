import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Smartphone, Store, RotateCcw } from 'lucide-react';
import { useStore, setLang, resetDemo } from './lib/store';
import CustomerApp from './customer/CustomerApp';
import WorkshopApp from './workshop/WorkshopApp';

// Full-screen mode for real phones: the client holds the app in their hand.
// Both sides share one store, so a floating switcher flips between customer and workshop.
export default function MobileApp({ initial = 'customer' }) {
  const s = useStore();
  const [side, setSide] = useState(initial);
  const t = (ar, en) => (s.lang === 'ar' ? ar : en);

  // badge the other side when it receives a notification
  const seen = useRef({ ...s.pulse });
  const [unread, setUnread] = useState({ customer: false, workshop: false });
  useEffect(() => {
    const other = side === 'customer' ? 'workshop' : 'customer';
    if (s.pulse[other] > seen.current[other]) setUnread((u) => ({ ...u, [other]: true }));
    seen.current = { ...s.pulse };
  }, [s.pulse, side]);
  const go = (k) => { setSide(k); setUnread((u) => ({ ...u, [k]: false })); };

  return (
    <div className="fixed inset-0 bg-cream overflow-hidden" style={{ height: '100dvh' }}>
      <div className="absolute inset-0">{side === 'customer' ? <CustomerApp /> : <WorkshopApp />}</div>
      <div dir="ltr" className="absolute top-[7px] left-1/2 -translate-x-1/2 z-[80] flex items-center gap-1 bg-ink/90 backdrop-blur-xl rounded-full p-1 shadow-[0_8px_24px_-8px_rgba(0,0,0,.6)] ring-1 ring-white/10">
        {[['customer', Smartphone, t('العميل', 'Customer')], ['workshop', Store, t('الورشة', 'Workshop')]].map(([k, I, l]) => (
          <button key={k} onClick={() => go(k)} className={`relative h-8 px-3 rounded-full text-[12px] font-bold flex items-center gap-1.5 ${side === k ? 'text-ink' : 'text-white/65'}`}>
            {side === k && <motion.span layoutId="mside" className="absolute inset-0 bg-white rounded-full" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <I size={13} className="relative" /><span className="relative">{l}</span>
            {unread[k] && side !== k && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#ff5c8a] animate-pulse" />}
          </button>
        ))}
        <button onClick={() => setLang(s.lang === 'ar' ? 'en' : 'ar')} className="h-8 px-2.5 rounded-full text-[11.5px] font-bold text-white/65">{s.lang === 'ar' ? 'EN' : 'ع'}</button>
        <button onClick={() => { resetDemo(); go('customer'); }} aria-label={t('إعادة الضبط', 'Reset')} className="h-8 w-8 grid place-items-center rounded-full text-white/65"><RotateCcw size={13} /></button>
      </div>
    </div>
  );
}
