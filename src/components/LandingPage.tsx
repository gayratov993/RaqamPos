import React, { useState } from 'react';
import { ArrowRight, Check, CreditCard, Layers, ShieldCheck, Store, TrendingUp, Users } from 'lucide-react';
import { formatUZS, ROLE_LABELS, TARIFF_PLANS, type TariffPlanId, type UserRole } from '../shared/posLogic';
import { useAppDispatch } from '../store/hooks';
import { setPreferredPlanOnLanding, setSurface } from '../store/slices/uiSlice';

interface DemoItem {
  id: string;
  name: string;
  price: number;
  cost: number;
  image: string;
}

const DEMO_ITEMS: DemoItem[] = [
  {
    id: 'demo-latte',
    name: 'Muzli Karamel Latte',
    price: 34000,
    cost: 12500,
    image: '/src/assets/images/product_espresso_1796812969948.jpg',
  },
  {
    id: 'demo-croissant',
    name: 'Sariyog‘li Kruassan',
    price: 26000,
    cost: 9000,
    image: '/src/assets/images/product_croissant_1796812970696.jpg',
  },
  {
    id: 'demo-olive',
    name: 'Zaytun Yog‘i 500ml',
    price: 118000,
    cost: 78000,
    image: '/src/assets/images/product_olive_oil_1796812971072.jpg',
  },
  {
    id: 'demo-headphones',
    name: 'Studiya Quloqchini Pro',
    price: 640000,
    cost: 420000,
    image: '/src/assets/images/product_headphones_1796812971134.jpg',
  },
];

const ROLE_MATRIX: { capability: string; owner: boolean; manager: boolean; cashier: boolean; warehouse: boolean }[] = [
  { capability: 'Kassa sotuvi va chek chiqarish', owner: true, manager: true, cashier: true, warehouse: false },
  { capability: 'Smena ochish va Z-hisobot yopish', owner: true, manager: true, cashier: true, warehouse: false },
  { capability: 'Chegirma berish va chekni qaytarish', owner: true, manager: true, cashier: false, warehouse: false },
  { capability: 'Ombor kirimi, chiqimi va inventarizatsiya', owner: true, manager: true, cashier: false, warehouse: true },
  { capability: 'Moliyaviy tahlil va sof foyda hisobotlari', owner: true, manager: true, cashier: false, warehouse: false },
  { capability: 'AI Biznes-tahlilchi (High Thinking Mode)', owner: true, manager: true, cashier: false, warehouse: false },
  { capability: 'Kassir va omborchi hisoblarini ochish', owner: true, manager: true, cashier: false, warehouse: false },
  { capability: 'Filiallar, tariflar va xavfsizlik audit jurnali', owner: true, manager: false, cashier: false, warehouse: false },
];

export const LandingPage: React.FC<{ isAuthenticated: boolean }> = ({ isAuthenticated }) => {
  const dispatch = useAppDispatch();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [demoCart, setDemoCart] = useState<Record<string, number>>({
    'demo-latte': 2,
    'demo-croissant': 1,
  });
  const [demoMethod, setDemoMethod] = useState<'Naqd' | 'Uzcard' | 'Payme'>('Uzcard');

  const handleOpenApp = (planId?: TariffPlanId) => {
    if (planId) {
      dispatch(setPreferredPlanOnLanding(planId));
    }
    dispatch(setSurface(isAuthenticated ? 'workspace' : 'auth'));
  };

  const demoTotal = DEMO_ITEMS.reduce((sum, item) => sum + item.price * (demoCart[item.id] ?? 0), 0);
  const demoCost = DEMO_ITEMS.reduce((sum, item) => sum + item.cost * (demoCart[item.id] ?? 0), 0);
  const demoProfit = demoTotal - demoCost;

  const incrementDemo = (id: string) => {
    setDemoCart((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const decrementDemo = (id: string) => {
    setDemoCart((prev) => {
      const nextQty = Math.max(0, (prev[id] ?? 0) - 1);
      return { ...prev, [id]: nextQty };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones, single-line controls, zero pills */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            RaqamPOS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#imkoniyatlar" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Imkoniyatlar
            </a>
            <a href="#uskunalar" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Uskunalar
            </a>
            <a href="#tariflar" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Tariflar
            </a>
            <a href="#rollar" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Rollar
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleOpenApp()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Ishchi oynaga o‘tish' : 'Tizimga kirish'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-between lg:col-span-6 py-2">
              <div>
                <p className="text-sm font-medium text-emerald-700">
                  Toshkent va O‘zbekiston chakana savdo tarmoqlari uchun POS platforma
                </p>
                <h1
                  className="mt-4 font-display font-bold tracking-tight text-slate-900 leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Savdo, ombor va kassani yagona tizimda boshqaring
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  RaqamPOS — do‘kon, kafe, dorixona va savdo tarmoqlari uchun mo‘ljallangan tezkor kassa terminali, real vaqtdagi ombor hisobi, smena Z-hisobotlari hamda Uzcard, Humo, Payme va Click to‘lovlarini birlashtiruvchi xavfsiz tizim.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleOpenApp()}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                  >
                    <span>Jonli tizimni ochish</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#tariflar"
                    className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Tariflarni ko‘rish
                  </a>
                </div>
              </div>

              <div className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span>OFD fiskal cheklar</span>
                <span aria-hidden="true">·</span>
                <span>Ko‘p rolli xavfsiz kirish</span>
                <span aria-hidden="true">·</span>
                <span>O‘zbekiston so‘mida aniq marja</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                <img
                  src="/src/assets/images/hero_tashkent_retail_1796812970478.jpg"
                  alt="Toshkentdagi zamonaviy savdo nuqtasi va RaqamPOS kassa terminali"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-medium text-emerald-300">Chilonzor Flagman · Jonli kassa oqimi</p>
                  <p className="mt-1 text-lg font-semibold">
                    Har bir chek darhol ombor qoldig‘ini kamaytiradi va sof foydani hisoblaydi
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width KPI Strip */}
          <div className="mt-10 grid grid-cols-2 gap-4 border-y border-slate-200 bg-white px-6 py-6 rounded-xl lg:grid-cols-4 lg:gap-8">
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">0.4 sek</p>
              <p className="mt-1 text-sm text-slate-600">Shtrix-kod skaneridan chek urishgacha</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">5 xil</p>
              <p className="mt-1 text-sm text-slate-600">Naqd, Uzcard, Humo, Payme va Click</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">4 daraja</p>
              <p className="mt-1 text-sm text-slate-600">Ega, Menejer, Kassir va Omborchi rollari</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">100%</p>
              <p className="mt-1 text-sm text-slate-600">Serverda tekshiriladigan qoldiq va audit</p>
            </div>
          </div>
        </section>

        {/* Interactive POS Mechanism Preview + Capabilities */}
        <section id="imkoniyatlar" className="mx-auto max-w-7xl px-6 py-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Real savdo jarayoni uchun ishlab chiqilgan
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Kassir ortiqcha oynalarsiz tez xizmat ko‘rsatadi, omborchi kirim-chiqimni yuritadi, rahbar esa har bir so‘m foyda va xodim harakatini nazorat qiladi.
              </p>

              <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">01. Tezkor kassa va kechiktirilgan cheklar</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Shtrix-kod qidiruvi, aralash to‘lov (qisman naqd + karta), qaytim hisobi va navbatdagi mijoz chekini vaqtincha ushlab turish.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">02. Avtomatik ombor va tannarx nazorati</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Har bir sotuvda qoldiq atomar tarzda kamayadi, kam qolgan tovarlar ajratib ko‘rsatiladi, vozvrat qilinganda qoldiq tiklanadi.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">03. Smena va Z-hisobot aniqligi</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Smena yopilishida kutilayotgan naqd pul, haqiqiy kassadagi pul va farq avtomatik hisoblanadi.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">04. AI Biznes-tahlilchi (High Thinking Mode)</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Haqiqiy savdo va ombor ma’lumotlaringiz asosida foyda marjasini oshirish va xarid rejasini tuzish bo‘yicha chuqur tahlil.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Mini-POS Widget */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Interaktiv Kassa Namunasi</h3>
                  <p className="text-xs text-slate-500">Tovarlarni bosing va real vaqtdagi chek hisobini sinab ko‘ring</p>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['Naqd', 'Uzcard', 'Payme'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDemoMethod(m)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        demoMethod === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-7 grid grid-cols-2 gap-3">
                  {DEMO_ITEMS.map((item) => {
                    const qty = demoCart[item.id] ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-12 w-12 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                            <p className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                              {formatUZS(item.price)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2">
                          <span className="font-mono text-xs text-slate-500 tabular-nums">Savatda: {qty}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`${item.name} kamaytirish`}
                              onClick={() => decrementDemo(item.id)}
                              className="h-7 w-7 rounded border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              -
                            </button>
                            <button
                              type="button"
                              aria-label={`${item.name} qo‘shish`}
                              onClick={() => incrementDemo(item.id)}
                              className="h-7 w-7 rounded bg-slate-900 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="md:col-span-5 flex flex-col justify-between rounded-lg bg-slate-900 p-5 text-white">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>To‘lov turi</span>
                      <span className="font-mono text-emerald-400">{demoMethod}</span>
                    </div>
                    <div className="mt-4 space-y-2 border-b border-slate-800 pb-4 text-sm">
                      {DEMO_ITEMS.filter((i) => (demoCart[i.id] ?? 0) > 0).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2">
                          <span className="truncate text-slate-300">
                            {item.name} × {demoCart[item.id]}
                          </span>
                          <span className="font-mono text-slate-100 tabular-nums shrink-0">
                            {formatUZS(item.price * demoCart[item.id])}
                          </span>
                        </div>
                      ))}
                      {demoTotal === 0 && (
                        <p className="text-xs text-slate-400">Chap tomondan tovar tanlang.</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Taxminiy sof foyda</span>
                      <span className="font-mono text-emerald-400 tabular-nums">{formatUZS(demoProfit)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-medium text-slate-300">Jami to‘lov</span>
                      <span className="font-mono text-xl font-bold text-white tabular-nums">
                        {formatUZS(demoTotal)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenApp()}
                      className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
                    >
                      To‘liq terminalda ochish
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Hardware & Industries */}
        <section id="uskunalar" className="border-y border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src="/src/assets/images/pos_hardware_kit_1796812970227.jpg"
                    alt="RaqamPOS savdo uskunalari to‘plami: sensorli monoblok, termal chek printer, 2D skaner va NFC terminal"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-6">
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                  Har qanday kassa uskunasi bilan mos ishlaydi
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  RaqamPOS brauzer orqali Windows, Android planshetlar, ikki ekranli sensorli monobloklar, 58mm/80mm termal printerlar va USB/Bluetooth shtrix-kod skanerlari bilan to‘g‘ridan-to‘g‘ri ishlaydi.
                </p>
                <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Store className="h-4 w-4 text-emerald-600" />
                      <span>Supermarket va mini-market</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Tezkor shtrix-kod skaneri, tarozi va ko‘p kassali navbat boshqaruvi.
                    </p>
                  </div>
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <CreditCard className="h-4 w-4 text-emerald-600" />
                      <span>Kafe va kofe shoxobchalari</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Porsiyalar hisobi, kechiktirilgan buyurtmalar va tezkor QR to‘lovlar.
                    </p>
                  </div>
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Layers className="h-4 w-4 text-emerald-600" />
                      <span>Kiyim-kechak va elektronika</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      SKU boshqaruvi, foyda marjasi tahlili va kafolatli chek arxivi.
                    </p>
                  </div>
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                      <span>Tarmoq bizneslari</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Bir nechta filiallarni yagona kabinetdan real vaqtda kuzatish.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tariffs Section */}
        <section id="tariflar" className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Shaffof tariflar va o‘sishga mos rejalar
              </h2>
              <p className="mt-2 max-w-2xl text-base text-slate-600">
                Biznesingiz hajmiga mos tarifni tanlang. Yillik to‘lovda 20% chegirma avtomatik qo‘llanadi va tizim ichida istalgan vaqtda rejani o‘zgartirish mumkin.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/80 p-1 self-start">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Oylik to‘lov
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'annual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Yillik to‘lov (-20%)
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {(['start', 'biznes', 'korporativ'] as TariffPlanId[]).map((planId) => {
              const plan = TARIFF_PLANS[planId];
              const price = billingCycle === 'annual' ? plan.annualMonthlyPriceUZS : plan.monthlyPriceUZS;
              const featured = planId === 'biznes';

              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-xl p-7 ${
                    featured
                      ? 'border-2 border-emerald-600 bg-white'
                      : 'border border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-bold text-slate-900">{plan.name}</h3>
                      {featured && (
                        <span className="text-xs font-semibold text-emerald-700">Eng ommabop</span>
                      )}
                    </div>
                    <p className="mt-1.5 min-h-[2.5rem] text-sm text-slate-600">{plan.audience}</p>

                    <div className="mt-6 border-y border-slate-200 py-5">
                      <p className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                        {formatUZS(price)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        har oy · {billingCycle === 'annual' ? 'yillik hisob-kitob asosida' : 'oylik obuna'}
                      </p>
                    </div>

                    <dl className="mt-5 space-y-2.5 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">Filiallar limiti</dt>
                        <dd className="font-mono font-semibold text-slate-900 tabular-nums">{plan.maxBranches} ta</dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">Xodimlar limiti</dt>
                        <dd className="font-mono font-semibold text-slate-900 tabular-nums">{plan.maxStaff} ta</dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">Tovarlar (SKU)</dt>
                        <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                          {plan.maxProducts.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ta
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">AI Biznes-tahlilchi</dt>
                        <dd className="font-medium text-slate-900">
                          {plan.aiInsightsEnabled ? 'Kiritilgan' : 'Mavjud emas'}
                        </dd>
                      </div>
                    </dl>

                    <ul className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-sm text-slate-700">
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenApp(plan.id)}
                    className={`mt-8 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      featured
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {plan.name} tarifini tanlash
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Roles & Security Matrix */}
        <section id="rollar" className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                  Rollar va server xavfsizligi arxitekturasi
                </h2>
                <p className="mt-2 max-w-2xl text-base text-slate-600">
                  Har bir xodim faqat o‘z vazifasiga tegishli bo‘limlarni ko‘radi. Barcha ruxsatlar backend serverda tekshiriladi va audit jurnaliga yoziladi.
                </p>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Scrypt parol xeshlash</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-600" />
                  <span>4 xil RBAC roli</span>
                </span>
              </div>
            </div>

            <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-5 py-3.5 font-semibold">Tizim imkoniyati</th>
                    {(['owner', 'manager', 'cashier', 'warehouse'] as UserRole[]).map((r) => (
                      <th key={r} className="px-5 py-3.5 text-center font-semibold">
                        {ROLE_LABELS[r]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {ROLE_MATRIX.map((row) => (
                    <tr key={row.capability} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900">{row.capability}</td>
                      {(['owner', 'manager', 'cashier', 'warehouse'] as const).map((r) => (
                        <td key={r} className="px-5 py-3.5 text-center">
                          {row[r] ? (
                            <span className="font-medium text-emerald-700">Ruxsat etilgan</span>
                          ) : (
                            <span className="text-slate-400">Cheklangan</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg font-bold text-slate-900">RaqamPOS</p>
            <p className="mt-1 text-xs text-slate-500">
              Toshkent sh., Bunyodkor shoh ko‘chasi 42 · Savdo va omborni avtomatlashtirish platformasi
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenApp()}
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            Kabinetga kirish
          </button>
        </div>
      </footer>
    </div>
  );
};
