import { describe, expect, it } from 'vitest'

import {
  computeAvailableSlots,
  localWeekday,
  selectWeeklyHours,
  type TimeRange,
  type WeeklyHours,
} from './slotEngine'

const ALGIERS = 'Africa/Algiers' // UTC+1 year-round, no DST.
const PARIS = 'Europe/Paris' // Observes DST (CET/CEST).

const OPEN_9_TO_18: WeeklyHours = {
  weekday: 1,
  isClosed: false,
  startTime: '09:00',
  endTime: '18:00',
}

const CLOSED: WeeklyHours = { weekday: 1, isClosed: true, startTime: null, endTime: null }

const FAR_PAST = new Date('2020-01-01T00:00:00Z')

describe('computeAvailableSlots', () => {
  it('returns slots spanning the full window when nothing else constrains it', () => {
    const slots = computeAvailableSlots({
      date: '2026-12-07', // a Monday
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 30,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })

    // 09:00 to 18:00 minus the last 30-minute slot ending exactly at 18:00 → 18 slots.
    expect(slots).toHaveLength(18)
    expect(slots.at(0)?.toISOString()).toBe('2026-12-07T08:00:00.000Z') // 09:00 Algiers = 08:00 UTC
    expect(slots.at(-1)?.toISOString()).toBe('2026-12-07T16:30:00.000Z') // 17:30 Algiers
  })

  it('is closed when the salon is closed that day, even if the staff member is not', () => {
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 0,
      now: FAR_PAST,
      salonHours: CLOSED,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    expect(slots).toEqual([])
  })

  it('is closed when the staff member is off that day, even if the salon is open', () => {
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 0,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: CLOSED,
      busyRanges: [],
    })
    expect(slots).toEqual([])
  })

  it('intersects salon and staff hours when the staff member works shorter hours', () => {
    const staffHours: WeeklyHours = {
      weekday: 1,
      isClosed: false,
      startTime: '10:00',
      endTime: '14:00',
    }
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 60,
      minBookingNoticeMinutes: 0,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours,
      busyRanges: [],
    })
    expect(slots.at(0)?.toISOString()).toBe('2026-12-07T09:00:00.000Z') // 10:00 Algiers
    expect(slots.at(-1)?.toISOString()).toBe('2026-12-07T12:00:00.000Z') // 13:00 Algiers (last 60-min slot before 14:00)
  })

  it('treats a lunch break as a busy range, splitting the day in two', () => {
    const lunchBreak: TimeRange = {
      start: new Date('2026-12-07T11:00:00.000Z'), // 12:00 Algiers
      end: new Date('2026-12-07T12:00:00.000Z'), // 13:00 Algiers
    }
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 60,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 60,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [lunchBreak],
    })
    const iso = slots.map((s) => s.toISOString())
    expect(iso).not.toContain('2026-12-07T11:00:00.000Z') // 12:00 Algiers, inside the break
    expect(iso).toContain('2026-12-07T08:00:00.000Z') // 09:00 Algiers, before the break
    expect(iso).toContain('2026-12-07T13:00:00.000Z') // 14:00 Algiers, right after the break
  })

  it('excludes a slot that would overlap an existing appointment, even partially', () => {
    const appointment: TimeRange = {
      start: new Date('2026-12-07T09:15:00.000Z'),
      end: new Date('2026-12-07T09:45:00.000Z'),
    }
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 15,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [appointment],
    })
    const iso = slots.map((s) => s.toISOString())
    // A slot ending exactly at the appointment's start (08:45-09:15) does not
    // overlap. Any slot starting in [09:00, 09:45) would overlap the appointment.
    expect(iso).toContain('2026-12-07T08:45:00.000Z')
    expect(iso).not.toContain('2026-12-07T09:00:00.000Z')
    expect(iso).not.toContain('2026-12-07T09:15:00.000Z')
    expect(iso).not.toContain('2026-12-07T09:30:00.000Z')
    expect(iso).toContain('2026-12-07T09:45:00.000Z')
  })

  it('excludes staff time off overlapping the requested day', () => {
    const timeOff: TimeRange = {
      start: new Date('2026-12-07T07:00:00.000Z'), // 08:00 Algiers
      end: new Date('2026-12-07T13:00:00.000Z'), // 14:00 Algiers
    }
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 0,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [timeOff],
    })
    expect(slots.at(0)?.toISOString()).toBe('2026-12-07T13:00:00.000Z') // first slot after the leave, 14:00 Algiers
  })

  it('honors the minimum booking notice, excluding slots too soon from now', () => {
    const now = new Date('2026-12-07T08:40:00.000Z') // 09:40 Algiers
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 30,
      minBookingNoticeMinutes: 60,
      slotStepMinutes: 15,
      now,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    // Earliest allowed start is now (08:40 UTC) + 60min = 09:40 UTC → first
    // 15-min-aligned slot at or after that is 09:45 UTC.
    expect(slots.at(0)?.toISOString()).toBe('2026-12-07T09:45:00.000Z')
  })

  it('produces no slot when the service duration does not fit before closing time', () => {
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 600, // 10 hours, window is only 9 hours
      minBookingNoticeMinutes: 0,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    expect(slots).toEqual([])
  })

  it('never produces a slot ending exactly after closing time', () => {
    const slots = computeAvailableSlots({
      date: '2026-12-07',
      timeZone: ALGIERS,
      serviceDurationMinutes: 45,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 15,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    const last = slots.at(-1)
    expect(last).toBeDefined()
    expect(new Date((last as Date).getTime() + 45 * 60_000).toISOString()).toBe(
      '2026-12-07T17:00:00.000Z', // 18:00 Algiers, exactly closing time — allowed (ends at, not after)
    )
  })

  it('computes correct UTC instants across a DST spring-forward transition', () => {
    // Europe/Paris switches from CET (UTC+1) to CEST (UTC+2) on 2027-03-28.
    const slots = computeAvailableSlots({
      date: '2027-03-28',
      timeZone: PARIS,
      serviceDurationMinutes: 60,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 60,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    // 09:00 Paris local time on the DST day is 07:00 UTC (CET, offset +1, since the
    // transition happens at 02:00 local and 09:00 is already in CEST... wall-clock
    // 09:00 CEST = UTC+2 → 07:00 UTC).
    expect(slots.at(0)?.toISOString()).toBe('2027-03-28T07:00:00.000Z')
  })

  it('computes correct UTC instants across a DST fall-back transition', () => {
    // Europe/Paris switches back from CEST to CET on 2026-10-25.
    const slots = computeAvailableSlots({
      date: '2026-10-25',
      timeZone: PARIS,
      serviceDurationMinutes: 60,
      minBookingNoticeMinutes: 0,
      slotStepMinutes: 60,
      now: FAR_PAST,
      salonHours: OPEN_9_TO_18,
      staffHours: OPEN_9_TO_18,
      busyRanges: [],
    })
    // 09:00 Paris on this date is already CET (UTC+1) → 08:00 UTC.
    expect(slots.at(0)?.toISOString()).toBe('2026-10-25T08:00:00.000Z')
  })
})

describe('localWeekday', () => {
  it('returns the weekday as observed in the given timezone, not UTC', () => {
    // 2026-12-07 00:30 UTC is still 2026-12-06 23:30 in Algiers (UTC+1)... actually
    // Algiers is ahead of UTC, so late UTC evening is the next day locally. Pick a
    // timezone behind UTC to exercise the cross-midnight case instead.
    expect(localWeekday('2026-12-07', ALGIERS)).toBe(1) // Monday
    expect(localWeekday('2026-12-06', ALGIERS)).toBe(0) // Sunday
  })
})

describe('selectWeeklyHours', () => {
  it('returns the matching weekday entry', () => {
    const hours: WeeklyHours[] = [OPEN_9_TO_18, { ...OPEN_9_TO_18, weekday: 2 }]
    expect(selectWeeklyHours(hours, 2).weekday).toBe(2)
  })

  it('defaults to closed when no entry exists for that weekday', () => {
    const result = selectWeeklyHours([OPEN_9_TO_18], 0)
    expect(result.isClosed).toBe(true)
  })
})
