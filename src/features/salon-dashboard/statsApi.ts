import { supabase } from '../../lib/supabaseClient'

export interface SalonStats {
  appointmentsPerDay: { date: string; count: number }[]
  estimatedRevenueDa: number
  topServices: { name: string; count: number }[]
  noShowRate: number
  totalAppointments: number
}

export async function computeSalonStats(salonId: string, days = 30): Promise<SalonStats> {
  const since = new Date()
  since.setDate(since.getDate() - days)

  const { data, error } = await supabase
    .from('appointments')
    .select('starts_at, status, services(name, price_da)')
    .eq('salon_id', salonId)
    .gte('starts_at', since.toISOString())

  if (error) throw error

  const perDay = new Map<string, number>()
  const perService = new Map<string, number>()
  let revenue = 0
  let noShowCount = 0
  let decidedCount = 0

  for (const row of data) {
    const day = row.starts_at.slice(0, 10)
    perDay.set(day, (perDay.get(day) ?? 0) + 1)

    const service = row.services as unknown as { name: string; price_da: number } | null
    if (service) {
      perService.set(service.name, (perService.get(service.name) ?? 0) + 1)
    }

    if (row.status === 'completed' || row.status === 'confirmed') {
      revenue += service?.price_da ?? 0
    }
    if (row.status !== 'pending' && row.status !== 'cancelled') {
      decidedCount += 1
      if (row.status === 'no_show') noShowCount += 1
    }
  }

  const appointmentsPerDay = Array.from(perDay.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const topServices = Array.from(perService.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return {
    appointmentsPerDay,
    estimatedRevenueDa: revenue,
    topServices,
    noShowRate: decidedCount > 0 ? noShowCount / decidedCount : 0,
    totalAppointments: data.length,
  }
}
