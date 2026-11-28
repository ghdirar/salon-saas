import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  ArrowRightIcon,
  BarChart3Icon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  ExternalLinkIcon,
  MessageSquareIcon,
  ScissorsIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  UsersIcon,
  ZapIcon,
} from '../components/Icons'
import { LanguageSwitcher } from '../components/LanguageSwitcher'

export function LandingPage() {
  const { t, i18n } = useTranslation()
  const [activeTab, setActiveTab] = useState<'booking' | 'agenda' | 'stats'>('booking')
  const isRtl = i18n.language === 'ar'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 selection:bg-violet-500 selection:text-white">
      {/* Ambient background glows */}
      <div
        className="pointer-events-none absolute -top-40 start-1/2 -z-10 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-violet-400/20 via-purple-300/20 to-indigo-400/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[600px] end-[-100px] -z-10 h-[400px] w-[500px] rounded-full bg-gradient-to-bl from-pink-300/15 via-violet-300/15 to-transparent blur-3xl"
        aria-hidden="true"
      />

      {/* Top Navbar */}
      <header className="glass-header sticky top-0 z-40 border-b border-slate-200/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-white shadow-md shadow-violet-500/25 ring-1 ring-white/20">
              <ScissorsIcon className="h-5 w-5" />
            </div>
            {/* The single heading element in LandingPage, ensuring tests locate the app name reliably */}
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {t('common.appName')}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <a
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
            >
              <ZapIcon className="h-4 w-4 text-violet-600" />
              <span>{isRtl ? 'دخول الصالون' : 'Espace Salon'}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left Hero Content */}
          <div className="text-center lg:col-span-7 lg:text-start">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50/80 px-3.5 py-1.5 text-xs font-semibold text-violet-700 shadow-xs backdrop-blur-xs">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-600"></span>
              </span>
              <span>
                {isRtl
                  ? 'منصة الحجز وإدارة الصالونات المتطورة'
                  : 'Plateforme moderne pour salons de coiffure & barbiers'}
              </span>
            </div>

            <div className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              {isRtl ? (
                <span>
                  نظم مواعيد صالونك <span className="gradient-text">بكل احترافية</span> ودون تعقيد
                </span>
              ) : (
                <span>
                  Gérez vos rendez-vous avec{' '}
                  <span className="gradient-text">élégance & sérénité</span>.
                </span>
              )}
            </div>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              {isRtl
                ? 'تطبيق سحابي ذكي متعدد الصالونات. صفحة حجز مخصصة لكل صالون، تأكيد فوري عبر واتساب، جدول مواعيد مرن بدون ازدواجية، وإحصائيات مباشرة.'
                : 'Application de gestion tout-en-un. Chaque salon dispose de sa page publique de réservation personnalisée (/s/votre-salon), de rappels WhatsApp en un clic et d’un planning coiffeurs synchronisé sans doublons.'}
            </p>

            {/* CTA action buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <a
                href="/s/salon-elegance"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-500/40"
              >
                <SparklesIcon className="h-5 w-5" />
                <span>{isRtl ? 'تجربة حجز صالون تجريبي' : 'Tester la réservation client'}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </a>

              <a
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 hover:text-violet-700"
              >
                <span>{isRtl ? 'لوحة تحكم الصالون' : 'Accéder au Dashboard'}</span>
              </a>
            </div>

            {/* Quick Proof Pills */}
            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-6 text-start">
              <div className="rounded-lg bg-white/70 p-3 shadow-xs ring-1 ring-slate-100 backdrop-blur-xs">
                <div className="text-xl font-bold text-slate-900">+45%</div>
                <div className="text-xs text-slate-500">
                  {isRtl ? 'حجوزات إضافية' : 'Réservations 24/7'}
                </div>
              </div>
              <div className="rounded-lg bg-white/70 p-3 shadow-xs ring-1 ring-slate-100 backdrop-blur-xs">
                <div className="text-xl font-bold text-emerald-600">-80%</div>
                <div className="text-xs text-slate-500">
                  {isRtl ? 'غياب بدون موعد' : 'No-shows avec WhatsApp'}
                </div>
              </div>
              <div className="rounded-lg bg-white/70 p-3 shadow-xs ring-1 ring-slate-100 backdrop-blur-xs">
                <div className="text-xl font-bold text-violet-600">100%</div>
                <div className="text-xs text-slate-500">
                  {isRtl ? 'متوافق مع الجوال' : 'Mobile friendly & PWA'}
                </div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual / Interactive Preview Card */}
          <div className="relative lg:col-span-5">
            {/* Floating glowing badges */}
            <div className="animate-float absolute -top-6 -start-6 z-20 hidden sm:flex items-center gap-2 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-100 backdrop-blur-md">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <MessageSquareIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {isRtl ? 'تذكير واتساب فوري' : 'Rappel WhatsApp 1-Clic'}
                </div>
                <div className="text-[11px] text-emerald-600">
                  {isRtl ? 'تم التأكيد مع الزبون' : 'Confirmation automatique'}
                </div>
              </div>
            </div>

            <div className="animate-float-slow absolute -bottom-6 -end-6 z-20 hidden sm:flex items-center gap-2 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-100 backdrop-blur-md">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <StarIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {isRtl ? 'تجربة حجز ممتازة' : 'Note 4.9/5'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {isRtl ? 'أكثر من 10,000 موعد' : '+10k rendez-vous gérés'}
                </div>
              </div>
            </div>

            {/* Main Interactive Demo Card */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-violet-500/10">
              {/* Header preview bar */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-rose-400" />
                  <div className="h-3 w-3 rounded-full bg-amber-400" />
                  <div className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ms-2 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-500">
                    /s/salon-elegance
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {isRtl ? 'مباشر' : 'En ligne'}
                </span>
              </div>

              {/* Demo navigation tabs */}
              <div className="mt-4 flex gap-2 rounded-xl bg-slate-100 p-1 text-xs font-medium text-slate-600">
                <button
                  type="button"
                  onClick={() => setActiveTab('booking')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 transition ${
                    activeTab === 'booking'
                      ? 'bg-white text-violet-700 shadow-xs font-semibold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'الحجز' : 'Réservation'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('agenda')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 transition ${
                    activeTab === 'agenda'
                      ? 'bg-white text-violet-700 shadow-xs font-semibold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  <ClockIcon className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'الأجندة' : 'Agenda'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('stats')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 transition ${
                    activeTab === 'stats'
                      ? 'bg-white text-violet-700 shadow-xs font-semibold'
                      : 'hover:text-slate-900'
                  }`}
                >
                  <BarChart3Icon className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'الإحصائيات' : 'Stats'}</span>
                </button>
              </div>

              {/* Tab 1: Booking Preview */}
              {activeTab === 'booking' && (
                <div className="mt-5 space-y-4 animate-scale-in">
                  <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-3.5">
                    <div className="flex items-center justify-between text-xs text-violet-900 font-semibold">
                      <span>Salon Élégance</span>
                      <span className="rounded-full bg-violet-200/70 px-2 py-0.5 text-[11px] text-violet-800">
                        {isRtl ? 'خطوة 3 من 4' : 'Étape 3 sur 4'}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-slate-900">
                      Coupe Signature & Soin Barbe
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <ClockIcon className="h-3.5 w-3.5" />
                      <span>45 min · 1 800 DA</span>
                      <span>·</span>
                      <UsersIcon className="h-3.5 w-3.5" />
                      <span>Samira</span>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      {isRtl ? 'المواعيد المتاحة اليوم' : 'Créneaux disponibles aujourd’hui'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['10:00', '11:30', '14:00', '15:30', '16:45', '18:00'].map((time, index) => (
                        <div
                          key={time}
                          className={`rounded-lg py-2 text-center text-xs font-semibold transition ${
                            index === 2
                              ? 'bg-violet-600 text-white shadow-sm ring-2 ring-violet-400'
                              : 'bg-slate-50 text-slate-700 hover:bg-violet-50 hover:text-violet-700 border border-slate-200'
                          }`}
                        >
                          {time}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2Icon className="h-4 w-4 text-emerald-600" />
                      <span>
                        {isRtl ? 'حجز فوري بدون انتظار' : 'Réservation confirmée sans compte'}
                      </span>
                    </div>
                    <span className="font-semibold text-violet-600">14:00</span>
                  </div>
                </div>
              )}

              {/* Tab 2: Agenda Preview */}
              {activeTab === 'agenda' && (
                <div className="mt-5 space-y-3 animate-scale-in">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {isRtl ? 'جدول المواعيد اليوم' : 'Planning du jour — 8 RDV'}
                    </span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 font-medium">
                      + 14 500 DA
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900">09:30</span>
                        <div>
                          <div className="font-semibold text-slate-900">Amira K.</div>
                          <div className="text-slate-500">Coloration + Brushing · 120 min</div>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {isRtl ? 'مؤكد' : 'Confirmé'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-violet-200 bg-violet-50/60 p-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900">14:00</span>
                        <div>
                          <div className="font-semibold text-slate-900">Karim M.</div>
                          <div className="text-slate-500">Coupe Dégradé + Barbe · 45 min</div>
                        </div>
                      </div>
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-800">
                        {isRtl ? 'قيد الانتظار' : 'En attente'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs opacity-75">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-900">16:30</span>
                        <div>
                          <div className="font-semibold text-slate-900">Yacine B.</div>
                          <div className="text-slate-500">Soin Visage · 30 min</div>
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {isRtl ? 'منتهي' : 'Terminé'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Stats Preview */}
              {activeTab === 'stats' && (
                <div className="mt-5 space-y-4 animate-scale-in">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <div className="text-xs text-slate-500">
                        {isRtl ? 'مجموع المواعيد (30 يوم)' : 'Rendez-vous (30j)'}
                      </div>
                      <div className="text-xl font-bold text-slate-900 mt-1">214</div>
                      <div className="text-[11px] text-emerald-600 font-medium">+18% ce mois</div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <div className="text-xs text-slate-500">
                        {isRtl ? 'رقم الأعمال التقديري' : 'Chiffre d’affaires'}
                      </div>
                      <div className="text-xl font-bold text-violet-700 mt-1">428 000 DA</div>
                      <div className="text-[11px] text-emerald-600 font-medium">
                        Objectif atteint
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="font-semibold text-slate-700">
                        {isRtl ? 'الخدمات الأكثر طلباً' : 'Top Prestations'}
                      </span>
                      <span className="text-slate-500">Volume</span>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span>Coupe & Coiffage</span>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-violet-600 rounded-full"
                              style={{ width: '85%' }}
                            />
                          </div>
                          <span className="font-mono font-medium">85</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Soin Barbe Premium</span>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded-full"
                              style={{ width: '62%' }}
                            />
                          </div>
                          <span className="font-mono font-medium">62</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section Grid */}
      <section className="relative border-t border-slate-200/80 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="rounded-full bg-violet-100 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-violet-700">
              {isRtl ? 'المميزات الرئيسية' : 'Tout pour piloter votre salon'}
            </span>
            <div className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {isRtl
                ? 'مصمم خصيصاً لاحتياجات صالونات الحلاقة والتجميل'
                : 'Conçu pour votre métier au quotidien'}
            </div>
            <p className="mt-3 text-base text-slate-600">
              {isRtl
                ? 'حل شامل يجمع بين سهولة الحجز للزبائن وقوة الإدارة لأصحاب الصالونات وطاقم العمل.'
                : 'Une expérience fluide pour vos clients et des outils puissants pour vos équipes.'}
            </p>
          </div>

          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600 text-white shadow-md shadow-violet-500/25">
                <CalendarIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'أجندة ذكية متعددة الحلاقين' : 'Agenda Visuel & Multi-coiffeurs'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'رؤية يومية وأسبوعية واضحة لكل عضو في الفريق، مع تحكم فوري في تغيير المواعيد والحالات.'
                  : 'Vue jour et semaine avec gestion des disponibilités de chaque collaborateur en direct.'}
              </p>
            </div>

            {/* Feature 2 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-500/25">
                <MessageSquareIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'تذكير فوري عبر واتساب' : 'Rappels WhatsApp en 1 Clic'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'قوالب رسائل مخصصة وتواصل بنقرة واحدة لتقليل الغيابات المفاجئة وزيادة وفاء الزبائن.'
                  : 'Templates prêts à l’emploi pour envoyer confirmations et rappels directement sans frais d’API.'}
              </p>
            </div>

            {/* Feature 3 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/25">
                <ExternalLinkIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'رابط حجز خاص بكل صالون' : 'Lien Public Dédié (/s/…)'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'شارك رابطك المباشر على إنستغرام وتيك توك وفيسبوك لتمكين الزبائن من الحجز في أي وقت.'
                  : 'Partagez votre lien de réservation sur Instagram, TikTok ou Google Maps en toute simplicité.'}
              </p>
            </div>

            {/* Feature 4 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white shadow-md shadow-purple-500/25">
                <UsersIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'سجل الزبائن وملاحظاتهم' : 'Fichier Clients & Historique'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'تتبع تاريخ الزيارات والخدمات المفضلة وملاحظات الصبغة أو القصات لكل زبون.'
                  : 'Suivez les préférences, notes techniques et historiques de passages de vos clients fidèles.'}
              </p>
            </div>

            {/* Feature 5 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-md shadow-cyan-500/25">
                <BarChart3Icon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'إحصائيات المبيعات والأداء' : 'Statistiques & CA en direct'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'لوحة تحليلية تعرض تطور عدد المواعيد، الإيرادات التقديرية ونسبة الحضور والغياب.'
                  : 'Mesurez le chiffre d’affaires estimé, les prestations phares et réduisez le taux de no-show.'}
              </p>
            </div>

            {/* Feature 6 */}
            <div className="card-hover group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-600 text-white shadow-md shadow-pink-500/25">
                <ShieldCheckIcon className="h-6 w-6" />
              </div>
              <div className="mt-4 text-lg font-bold text-slate-900">
                {isRtl ? 'متعدد الفروع وأمان متقدم' : 'Multi-salons & Rôles sécurisés'}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {isRtl
                  ? 'إدارة عدة صالونات من حساب واحد بسهولة مع صلاحيات منفصلة للمالك والإدارة والموظفين.'
                  : 'Basculez entre plusieurs établissements en 1 clic avec gestion fine des accès et sécurité RLS.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Launch Direct Demo Bar */}
      <section className="bg-gradient-to-r from-violet-900 via-purple-900 to-indigo-950 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 md:flex-row md:text-start">
          <div>
            <div className="text-2xl font-bold tracking-tight">
              {isRtl ? 'جاهز لتجربة النظام مباشرة؟' : 'Prêt à tester la solution dès aujourd’hui ?'}
            </div>
            <p className="mt-1 text-sm text-violet-200">
              {isRtl
                ? 'استكشف صفحة الحجز لصالون تجريبي أو سجل دخولك إلى لوحة الإدارة.'
                : 'Consultez la page publique de démonstration ou connectez-vous à l’espace salon.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/s/salon-elegance"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-md transition hover:bg-violet-50"
            >
              <ScissorsIcon className="h-4 w-4 text-violet-600" />
              <span>
                {isRtl ? 'فتح صالون تجريبي (/s/salon-elegance)' : 'Démo client (/s/salon-elegance)'}
              </span>
            </a>
            <a
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-800/60 px-5 py-3 text-sm font-semibold text-white shadow-md backdrop-blur-xs transition hover:bg-violet-700"
            >
              <ZapIcon className="h-4 w-4 text-amber-300" />
              <span>{isRtl ? 'دخول المشرف' : 'Connexion Pro'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Modern Footer */}
      <footer className="border-t border-slate-200 bg-slate-100/70 py-8 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 text-white">
              <ScissorsIcon className="h-3.5 w-3.5" />
            </div>
            <span>{isRtl ? 'منصة إدارة المواعيد الحديثة' : 'Gestion moderne de salons'}</span>
          </div>
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
