import {
  get, later, clearTimers, flushTimers, setStory, resetDemo,
  custGo, startWizard, pickMake, pickModel, pickYear, setQuery, pickPart, answer, addPhoto, toggleRegCard, wizNext,
  submitWizard, sendRequest, wsOpenRequest, wsForm, wsSubmitOffer, wsSetTab, setSort, openOffer, chooseOffer,
  payStart, payConfirm, reveal, wsPinPress, complete, setRating, sendRating, setCust, setWs, setView,
  setCustField, submitRegistration,
} from './store';

const C = (ar, en) => ({ ar, en });
const S = (ms, fn) => later(ms, fn, 'story');
const typeQuery = (text, start = 0, speed = 160) => text.split('').forEach((_, i) => S(start + i * speed, () => setQuery(text.slice(0, i + 1))));

export const STEPS = [
  C('الطلب', 'Request'),
  C('وصول للورش', 'Reach workshops'),
  C('العروض', 'Offers'),
  C('الاختيار', 'Choose'),
  C('دفع العربون', 'Deposit'),
  C('الكشف', 'Reveal'),
  C('الاستلام بالكود', 'Pickup code'),
  C('التقييم', 'Rating'),
];

export const BEATS = [
  {
    step: 0, dur: 3600,
    caption: C('محمد يملك تويوتا كامري 2018، انكسر مصباحه الأمامي اليمين… فيفتح تطبيق CARVO.', 'Mohammed drives a 2018 Toyota Camry. His front-right headlight is broken… so he opens CARVO.'),
    run: () => { custGo('home'); setWs({ tab: 'new' }); },
  },
  {
    step: 0, dur: 2600,
    caption: C('يختار سيارته بثلاث نقرات: تويوتا ← كامري ← 2018', 'He picks his car in three taps: Toyota → Camry → 2018'),
    run: () => { startWizard(); S(500, () => pickMake('toyota')); S(1100, () => pickModel('camry')); S(1700, () => pickYear(2018)); },
  },
  {
    step: 0, dur: 3000,
    caption: C('يكتب اسم القطعة بلهجته «شمعة»… وCARVO يفهم أنها «مصباح أمامي»', 'He types the Gulf word “شمعة”… CARVO understands it means “Headlight”'),
    run: () => { wizNext(); setQuery(''); typeQuery('شمعة', 400, 200); S(2100, () => pickPart('headlight')); },
  },
  {
    step: 0, dur: 2600,
    caption: C('أسئلة ذكية حسب نوع القطعة — مع خيار «لا أعرف»', 'Smart questions per part type — with an “I don’t know” option'),
    run: () => { wizNext(); S(600, () => answer('side', 'right')); S(1400, () => answer('tech', 'idk')); },
  },
  {
    step: 0, dur: 2600,
    caption: C('يرفق صورة القطعة المكسورة وصورة الاستمارة', 'He attaches a photo of the broken part and his registration card'),
    run: () => { wizNext(); S(500, () => addPhoto()); S(1000, () => addPhoto()); S(1600, () => toggleRegCard()); },
  },
  {
    step: 0, dur: 3500,
    caption: C('تحقق سريع برمز واتساب — يُعبّأ تلقائياً ✓', 'Quick WhatsApp code verification — auto-filled ✓'),
    run: () => submitWizard(),
  },
  {
    step: 0, dur: 3400,
    caption: C('أول طلب له: يكتب اسمه، ويختار لغته، ويوافق على الشروط — والبريد اختياري', 'First request: he types his name, picks his language and accepts the terms — email is optional'),
    run: () => {
      if (get().cust.screen !== 'register') setCust({ screen: 'register' });
      'محمد'.split('').forEach((_, i) => S(300 + i * 180, () => setCustField({ regName: 'محمد'.slice(0, i + 1) })));
      S(1300, () => setCustField({ regLang: 'ar' }));
      S(2000, () => setCustField({ consentTerms: true }));
      S(2500, () => setCustField({ consentWa: true }));
    },
  },
  {
    step: 1, dur: 3000,
    caption: C('خلال ثوانٍ يصل الطلب P-125 لكل ورش تويوتا المتخصصة — بدون اسم العميل أو رقمه', 'In seconds, request P-125 reaches every Toyota specialist workshop — without the customer’s name or number'),
    run: () => (get().cust.registered ? sendRequest() : submitRegistration()),
  },
  {
    step: 2, dur: 4300,
    caption: C('ورشة النور تكتب سعرها 250 ريال… والعمولة تُحسب لحظياً', 'Al Noor workshop types QAR 250… and the commission is calculated live'),
    run: () => {
      const id = get().request?.id || 'P-125';
      wsOpenRequest(id);
      wsForm({ price: '', type: 'oem_used', condition: 'excellent', warranty: 14, partNo: '81130-06D10' });
      ['2', '25', '250'].forEach((v, i) => S(700 + i * 300, () => wsForm({ price: v })));
      S(3500, () => { flushTimers('offers', 2); wsSubmitOffer(); });
    },
  },
  {
    step: 2, dur: 3000,
    caption: C('العروض تتوالى على هاتف محمد — هوية الورش مخفية حتى دفع العربون', 'Offers stream into Mohammed’s phone — workshop identities stay hidden until the deposit'),
    run: () => { wsSetTab('offers'); S(1600, () => flushTimers('offers')); },
  },
  {
    step: 3, dur: 2200,
    caption: C('يرتّب العروض من الأرخص…', 'He sorts offers by cheapest…'),
    run: () => { flushTimers('offers'); if (get().cust.screen !== 'offers') custGo('offers'); setSort('cheapest'); },
  },
  {
    step: 3, dur: 3000,
    caption: C('…ويفتح عرض 250 ريال: صور بعلامة CARVO المائية، الحالة، والضمان', '…and opens the QAR 250 offer: watermarked photos, condition and warranty'),
    run: () => openOffer('O-1265'),
  },
  {
    step: 4, dur: 3400,
    caption: C('يدفع عربوناً 37.50 ريال فقط لحجز القطعة — والباقي 212.50 نقداً بعد المعاينة', 'He pays just QAR 37.50 to reserve — the QAR 212.50 balance is cash after inspection'),
    run: () => chooseOffer('O-1265'),
  },
  {
    step: 4, dur: 3600,
    caption: C('دفع آمن بلمسة واحدة', 'Secure one-touch payment'),
    run: () => { payStart(); S(1000, () => payConfirm()); },
  },
  {
    step: 5, dur: 4800,
    caption: C('لحظة الكشف! تظهر الورشة وكود الاستلام 4827 — والصفقة تصل للورشة فوراً', 'The reveal! Workshop details and pickup code 4827 appear — and the deal lands at the workshop instantly'),
    run: () => reveal(),
  },
  {
    step: 6, dur: 2800,
    caption: C('في الورشة: يعاين محمد القطعة ويدفع الباقي 212.50 ريال نقداً…', 'At the workshop: Mohammed inspects the part and pays QAR 212.50 cash…'),
    run: () => wsSetTab('prep'),
  },
  {
    step: 6, dur: 2900,
    caption: C('…ثم يعطيهم الكود، والورشة تُدخله لإتمام الصفقة', '…then shares the code, and the workshop enters it to close the deal'),
    run: () => '4827'.split('').forEach((d, i) => S(300 + i * 420, () => wsPinPress(d))),
  },
  {
    step: 7, dur: 3000,
    caption: C('اكتملت الصفقة ✓ — إيصال فوري للعميل', 'Deal completed ✓ — instant receipt for the customer'),
    run: () => complete(),
  },
  {
    step: 7, dur: 3400,
    caption: C('محمد يقيّم الورشة بالنجوم ★★★★★ — ويصل التقييم لها فوراً', 'Mohammed rates the workshop with stars ★★★★★ — and it lands instantly'),
    run: () => {
      setWs({ successOpen: false });
      [1, 2, 3, 4, 5].forEach((n) => S(200 + n * 180, () => setRating(n)));
      S(1700, () => sendRating());
      S(2300, () => wsSetTab('history'));
    },
  },
  {
    step: 7, dur: 4000,
    caption: C('من الطلب إلى الاستلام في دقائق — هذه هي CARVO.', 'From request to pickup in minutes — this is CARVO.'),
    run: () => {},
  },
];

function runBeat(i) {
  clearTimers('storyNext');
  if (i >= BEATS.length) { setStory({ playing: false, done: true }); return; }
  setStory({ beat: i, done: false });
  BEATS[i].run();
  if (get().story.playing) later(BEATS[i].dur, () => runBeat(i + 1), 'storyNext');
}

export function storyPlay() {
  const st = get().story;
  if (st.beat < 0 || st.done) {
    resetDemo();
    setView('live');
    setStory({ playing: true, beat: -1, done: false });
    later(300, () => runBeat(0), 'storyNext');
  } else {
    setStory({ playing: true });
    later(500, () => runBeat(st.beat + 1), 'storyNext');
  }
}
export function storyPause() { clearTimers('storyNext'); setStory({ playing: false }); }
export function storyNext() {
  const st = get().story;
  clearTimers('storyNext');
  flushTimers('story');
  runBeat(st.beat + 1);
}
export function storyStop() { clearTimers('storyNext'); clearTimers('story'); setStory({ playing: false, beat: -1, done: false }); }
export function demoReset() { resetDemo(); }
export { setCust };
