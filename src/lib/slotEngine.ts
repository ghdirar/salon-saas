import { fromZonedTime, toZonedTime } from 'date-fns-tz'

/** Weekly opening/working hours for one weekday (0 = Sunday … 6 = Saturday). */
export interface WeeklyHours {
  weekday: number
  isClosed: boolean
  /** Local wall-clock time, 'HH:mm'. Required unless isClosed. */
  startTime: string | null
  endTime: string | null
}

/** A UTC instant interval during which a resource is unavailable. */
export interface TimeRange {
  start: Date
  end: Date
}

export interface SlotEngineInput {
  /** The local calendar date being requested, 'yyyy-MM-dd'. */
  date: string
  /** IANA timezone, e.g. 'Africa/Algiers'. */
  timeZone: string
  serviceDurationMinutes: number
  minBookingNoticeMinutes: number
  /** Spacing between candidate slot start times, in minutes. Default 15. */
  slotStepMinutes?: number
  /** Current instant, used to enforce the minimum booking notice. */
  now: Date
  /** The salon's opening hours for this weekday. */
  salonHours: WeeklyHours
  /** The staff member's working hours for this weekday. */
  staffHours: WeeklyHours
  /**
   * Every interval the staff member (or the salon) is unavailable during
   * this day: existing appointments, time off, exceptional closures,
   * and short breaks (modeled as a narrow time-off/closure interval).
   */
  busyRanges: TimeRange[]
}

function parseLocalDateTime(date: string, time: string, timeZone: string): Date {
  return fromZonedTime(`${date}T${time}:00`, timeZone)
}

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd
}

/**
 * Computes every valid appointment start time for a single staff member on
 * a single local calendar day, given the salon's and the staff member's
 * working hours and every interval that is already unavailable.
 */
export function computeAvailableSlots(input: SlotEngineInput): Date[] {
  const {
    date,
    timeZone,
    serviceDurationMinutes,
    minBookingNoticeMinutes,
    slotStepMinutes = 15,
    now,
    salonHours,
    staffHours,
    busyRanges,
  } = input

  if (
    salonHours.isClosed ||
    staffHours.isClosed ||
    !salonHours.startTime ||
    !salonHours.endTime ||
    !staffHours.startTime ||
    !staffHours.endTime
  ) {
    return []
  }

  // Effective working window: the intersection of salon and staff hours.
  const windowStartTime =
    salonHours.startTime > staffHours.startTime ? salonHours.startTime : staffHours.startTime
  const windowEndTime =
    salonHours.endTime < staffHours.endTime ? salonHours.endTime : staffHours.endTime

  if (windowStartTime >= windowEndTime) return []

  const windowStart = parseLocalDateTime(date, windowStartTime, timeZone)
  const windowEnd = parseLocalDateTime(date, windowEndTime, timeZone)
  const durationMs = serviceDurationMinutes * 60_000
  const stepMs = slotStepMinutes * 60_000
  const earliestAllowed = new Date(now.getTime() + minBookingNoticeMinutes * 60_000)

  const slots: Date[] = []
  for (
    let slotStart = windowStart.getTime();
    slotStart + durationMs <= windowEnd.getTime();
    slotStart += stepMs
  ) {
    const start = new Date(slotStart)
    const end = new Date(slotStart + durationMs)

    if (start < earliestAllowed) continue

    const isBusy = busyRanges.some((range) => overlaps(start, end, range.start, range.end))
    if (isBusy) continue

    slots.push(start)
  }

  return slots
}

/** Returns the weekday (0 = Sunday … 6 = Saturday) of `date` as observed in `timeZone`. */
export function localWeekday(date: string, timeZone: string): number {
  // Noon avoids any ambiguity around a DST transition at midnight.
  const noonUtc = fromZonedTime(`${date}T12:00:00`, timeZone)
  return toZonedTime(noonUtc, timeZone).getDay()
}

export function selectWeeklyHours(hours: WeeklyHours[], weekday: number): WeeklyHours {
  return (
    hours.find((h) => h.weekday === weekday) ?? {
      weekday,
      isClosed: true,
      startTime: null,
      endTime: null,
    }
  )
}
