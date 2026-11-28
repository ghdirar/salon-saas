import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router-dom'

import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  MessageSquareIcon,
  ScissorsIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
} from '../../components/Icons'
import { LanguageSwitcher } from '../../components/LanguageSwitcher'
import { useAuth } from './useAuth'

export function LoginPage() {
  const { t, i18n } = useTranslation()
  const { session, signInWithPassword } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const isRtl = i18n.language === 'ar'

  if (session) {
    const redirectTo = (location.state as { from?: string } | null)?.from ?? '/app'
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error: signInError } = await signInWithPassword(email, password)
    setSubmitting(false)
    if (signInError) setError(signInError)
  }

  function fillDemo(demoEmail: string, demoPass: string) {
    setEmail(demoEmail)
    setPassword(demoPass)
    setError(null)
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-slate-900 selection:bg-violet-500 selection:text-white sm:p-6 lg:p-10">
      {/* Dynamic Animated Ambient Background Orbs */}
      <div
        className="animate-pulse-glow pointer-events-none absolute -top-40 start-10 -z-10 h-[500px] w-[500px] rounded-full bg-violet-600/30 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="animate-float-slow pointer-events-none absolute -bottom-40 end-10 -z-10 h-[600px] w-[600px] rounded-full bg-indigo-600/25 blur-[140px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 start-1/2 -z-10 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-500/15 blur-[100px]"
        aria-hidden="true"
      />

      {/* Main Luxury Container */}
      <div className="relative mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl shadow-violet-950/50 backdrop-blur-2xl lg:flex-row">
        {/* Left Showcase Brand Panel (Visible on lg, adds rich modern dynamism) */}
        <div className="relative hidden w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 p-10 text-white lg:flex lg:w-1/2">
          {/* Subtle pattern overlay */}
          <div
            className="pointer-events-none absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"
            aria-hidden="true"
          />

          {/* Top Brand Badge */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-lg shadow-violet-500/30 ring-1 ring-white/30">
              <ScissorsIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">Salon SaaS</span>
              <span className="ms-2 rounded-full bg-violet-400/20 px-2 py-0.5 text-[10px] font-semibold text-violet-200">
                PRO
              </span>
            </div>
          </div>

          {/* Middle Animated Showcase Visual */}
          <div className="relative z-10 my-8 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-800/40 px-3 py-1 text-xs text-violet-200 backdrop-blur-xs">
              <SparklesIcon className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {isRtl ? 'تجربة إدارة صالون الجيل القادم' : 'Gestion de salon nouvelle génération'}
              </span>
            </div>

            <div className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              {isRtl ? (
                <span>
                  تحكم كامل في مواعيدك وفريقك <span className="text-violet-300">في مكان واحد</span>.
                </span>
              ) : (
                <span>
                  Pilotez votre salon avec{' '}
                  <span className="bg-gradient-to-r from-violet-300 via-pink-300 to-indigo-200 bg-clip-text text-transparent">
                    élégance & efficacité
                  </span>
                  .
                </span>
              )}
            </div>

            {/* Floating Live Appointment Mini Card */}
            <div className="animate-float rounded-2xl border border-white/15 bg-white/10 p-4 shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold text-violet-200">
                  <CalendarIcon className="h-3.5 w-3.5 text-violet-300" />
                  <span>Aujourd’hui · 15:00</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Confirmé
                </span>
              </div>
              <div className="mt-2 text-sm font-bold text-white">Coupe Dégradé & Taille Barbe</div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-300">
                <span>Client : Yacine M.</span>
                <span className="flex items-center gap-1 text-emerald-300 font-semibold text-[11px]">
                  <MessageSquareIcon className="h-3 w-3" /> WhatsApp envoyé
                </span>
              </div>
            </div>

            {/* Highlights List */}
            <ul className="space-y-2.5 text-xs text-violet-100">
              <li className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Rappels WhatsApp automatiques sans surcoût</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Planning coiffeurs synchronisé sans doublons</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2Icon className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Statistiques du chiffre d’affaires en temps réel</span>
              </li>
            </ul>
          </div>

          {/* Bottom Social Proof */}
          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-violet-200">
            <div className="flex items-center gap-1 text-amber-300">
              <StarIcon className="h-3.5 w-3.5" />
              <StarIcon className="h-3.5 w-3.5" />
              <StarIcon className="h-3.5 w-3.5" />
              <StarIcon className="h-3.5 w-3.5" />
              <StarIcon className="h-3.5 w-3.5" />
              <span className="ms-1 font-bold text-white">4.9/5</span>
            </div>
            <span>+10 000 rendez-vous gérés</span>
          </div>
        </div>

        {/* Right Side: Interactive Login Form */}
        <div className="flex w-full flex-col justify-between bg-white p-6 sm:p-10 lg:w-1/2">
          {/* Top Bar inside card */}
          <div className="flex items-center justify-between">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-violet-600 transition"
            >
              <span>←</span>
              <span>{isRtl ? 'الرئيسية' : 'Accueil'}</span>
            </a>
            <LanguageSwitcher />
          </div>

          {/* Form Header */}
          <div className="my-6">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25 lg:hidden">
              <ScissorsIcon className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t('common.appName')}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isRtl
                ? 'تسجيل الدخول إلى حساب الصالون'
                : 'Connectez-vous à votre espace salon professionnel'}
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Email Field */}
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              <span>{isRtl ? 'البريد الإلكتروني' : 'Adresse Email'}</span>
              <div className="relative flex items-center">
                <div className="pointer-events-none absolute start-3.5 text-slate-400">
                  <MailIcon className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  data-testid="login-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@salon.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 ps-10 pe-3.5 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-500/20"
                  autoComplete="email"
                />
              </div>
            </label>

            {/* Password Field */}
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              <div className="flex items-center justify-between">
                <span>{isRtl ? 'كلمة المرور' : 'Mot de passe'}</span>
              </div>
              <div className="relative flex items-center">
                <div className="pointer-events-none absolute start-3.5 text-slate-400">
                  <LockIcon className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  data-testid="login-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 ps-10 pe-11 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-2 focus:ring-violet-500/20"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute end-3.5 text-slate-400 hover:text-slate-600 transition"
                  title={showPassword ? 'Masquer' : 'Afficher'}
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-scale-in">
                <AlertCircleIcon className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              data-testid="login-submit"
              disabled={submitting}
              className="group relative mt-2 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{t('common.loading')}</span>
                </>
              ) : (
                <>
                  <span>{isRtl ? 'تسجيل الدخول' : 'Se connecter'}</span>
                  <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials Pill Bar */}
          <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold text-slate-500 mb-2 flex items-center justify-between">
              <span>
                {isRtl ? 'حسابات التجربة السريعة :' : 'Comptes de test (clic pour remplir) :'}
              </span>
              <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                DÉMO
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo('owner@salon-elegance.test', 'Test1234!')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 transition"
              >
                💇‍♂️ Salon Élégance
              </button>
              <button
                type="button"
                onClick={() => fillDemo('superadmin@salon-saas.test', 'Test1234!')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 transition"
              >
                ⚡ Super Admin
              </button>
            </div>
          </div>

          {/* Security Footer Notice */}
          <div className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-emerald-600" />
            <span>Connexion sécurisée SSL 256-bit</span>
          </div>
        </div>
      </div>
    </div>
  )
}
