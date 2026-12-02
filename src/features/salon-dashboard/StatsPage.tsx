import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  AlertCircleIcon,
  BarChart3Icon,
  CalendarIcon,
  DollarSignIcon,
  SparklesIcon,
} from '../../components/Icons'
import { computeSalonStats, type SalonStats } from './statsApi'
import { useSalon } from './useSalon'

export function StatsPage() {
  const { t } = useTranslation()
  const {
    membership: { salon_id: salonId },
  } = useSalon()
  const [stats, setStats] = useState<SalonStats | null>(null)

  useEffect(() => {
    void computeSalonStats(salonId).then(setStats)
  }, [salonId])

  if (!stats) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
          <p className="text-sm text-slate-500">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  const maxAppointments = Math.max(...stats.appointmentsPerDay.map((d) => d.count), 1)

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t('dashboard.stats')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Synthèse d’activité des 30 derniers jours</p>
        </div>
        <span className="glass-card inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-violet-700 shadow-2xs">
          <CalendarIcon className="h-3.5 w-3.5" />
          <span>30 derniers jours</span>
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className="glass-card card-hover animate-card-in relative overflow-hidden rounded-3xl p-5 shadow-lg shadow-slate-200/40"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Rendez-vous totaux</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <CalendarIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {stats.totalAppointments}
          </div>
          <div className="mt-1 text-xs text-slate-500">Prestations enregistrées</div>
        </div>

        <div
          className="glass-card card-hover animate-card-in relative overflow-hidden rounded-3xl p-5 shadow-lg shadow-slate-200/40"
          style={{ animationDelay: '70ms' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Chiffre d’affaires estimé</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <DollarSignIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-emerald-600">
            {stats.estimatedRevenueDa.toLocaleString()}{' '}
            <span className="text-lg font-bold">DA</span>
          </div>
          <div className="mt-1 text-xs text-emerald-700">Basé sur les tarifs des prestations</div>
        </div>

        <div
          className="glass-card card-hover animate-card-in relative overflow-hidden rounded-3xl p-5 shadow-lg shadow-slate-200/40"
          style={{ animationDelay: '140ms' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Taux de no-show</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertCircleIcon className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-amber-600">
            {Math.round(stats.noShowRate * 100)}%
          </div>
          <div className="mt-1 text-xs text-slate-500">Absences non honorées</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appointments per day chart */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/40">
          <h2 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3Icon className="h-4 w-4 text-violet-600" />
            <span>Rendez-vous par jour</span>
          </h2>
          <div className="max-h-72 overflow-y-auto space-y-2.5 pe-1">
            {stats.appointmentsPerDay.map((d) => {
              const widthPct = Math.round((d.count / maxAppointments) * 100)
              return (
                <div key={d.date} className="flex items-center gap-3 text-xs">
                  <span className="w-20 font-mono text-slate-500 shrink-0">{d.date}</span>
                  <div className="flex-1 h-5 rounded-lg bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 transition-all duration-500"
                      style={{ width: `${Math.max(widthPct, 4)}%` }}
                    />
                  </div>
                  <span className="w-6 font-bold text-slate-800 text-end shrink-0">{d.count}</span>
                </div>
              )
            })}
            {stats.appointmentsPerDay.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-6">
                Aucune donnée sur cette période.
              </p>
            )}
          </div>
        </div>

        {/* Top Services */}
        <div className="glass-card rounded-3xl p-6 shadow-xl shadow-slate-200/40">
          <h2 className="text-sm font-extrabold text-slate-900 mb-4 flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-violet-600" />
            <span>Prestations les plus demandées</span>
          </h2>
          <div className="space-y-3">
            {stats.topServices.map((s, index) => (
              <div
                key={s.name}
                className="animate-card-in flex items-center justify-between rounded-2xl border border-slate-100 bg-white/90 p-3.5 text-xs shadow-2xs"
                style={{ animationDelay: `${Math.min(index * 45, 250)}ms` }}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 font-bold text-violet-700 text-[11px]">
                    #{index + 1}
                  </div>
                  <span className="font-bold text-slate-800">{s.name}</span>
                </div>
                <span className="rounded-full bg-violet-50 px-3 py-1 font-bold text-violet-700 border border-violet-100">
                  {s.count} RDV
                </span>
              </div>
            ))}
            {stats.topServices.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-6">Aucune donnée disponible.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
