/** Pure calculation engine. Integer counts in, integer maths only. No UI imports. */
export const MSE_TARGET = 75 // per course
export const ESE_TARGET = 85 // overall
export const BLUE_FLOOR = 75 // blue forms: actual attendance must be ABOVE this

export interface Count { attended: number; conducted: number }
export type Level = 'safe' | 'close' | 'below' | 'nodata'

export function isValid({ attended, conducted }: Count): boolean {
  return Number.isInteger(attended) && Number.isInteger(conducted) && attended >= 0 && conducted >= 0 && attended <= conducted
}
export const percentage = (c: Count): number | null => (c.conducted > 0 ? (c.attended / c.conducted) * 100 : null)
/** Exact test, no floating point: attended/conducted >= target%. */
export const meets = (c: Count, target: number): boolean => c.conducted > 0 && c.attended * 100 >= target * c.conducted

/** Most further classes that can be missed: floor(attended / target - conducted), never negative. */
export const canMiss = (c: Count, target: number): number =>
  Math.max(0, Math.floor((c.attended * 100 - target * c.conducted) / target))

/** Consecutive classes to attend to get back to the target. 0 if already there or no classes yet. */
export const classesNeeded = (c: Count, target: number): number =>
  c.conducted === 0 || meets(c, target) ? 0 : Math.ceil((target * c.conducted - 100 * c.attended) / (100 - target))

/** 'close' means two or fewer misses left. */
export function level(c: Count, target: number): Level {
  if (c.conducted === 0) return 'nodata'
  if (!meets(c, target)) return 'below'
  return canMiss(c, target) <= 2 ? 'close' : 'safe'
}

/** One decimal place. Rounds down if rounding up would make a failing figure look like a pass. */
export function formatPct(c: Count, target?: number): string {
  const p = percentage(c)
  if (p === null) return '–'
  let s = (Math.round(p * 10) / 10).toFixed(1)
  for (const t of target ? [target] : [MSE_TARGET, ESE_TARGET]) {
    if (!meets(c, t) && Number(s) >= t) s = (Math.floor((c.attended * 1000) / c.conducted) / 10).toFixed(1)
  }
  return s + '%'
}

export const add = (c: Count, attend: number, miss: number): Count => ({
  attended: c.attended + attend,
  conducted: c.conducted + attend + miss,
})
export const sum = (list: Count[]): Count =>
  list.reduce((t, c) => ({ attended: t.attended + c.attended, conducted: t.conducted + c.conducted }), { attended: 0, conducted: 0 })

/** Credits turn absences into presences; conducted never changes and attended never exceeds it. */
export function credit(c: Count, periods: number): Count & { applied: number; unused: number } {
  const applied = Math.max(0, Math.min(periods, c.conducted - c.attended))
  return { attended: c.attended + applied, conducted: c.conducted, applied, unused: Math.max(0, periods - applied) }
}

export type BlueState =
  | 'none' // no medical periods entered
  | 'nodata'
  | 'not-needed' // already 85% or more
  | 'not-eligible' // not above 75%
  | 'unclear' // only above 75% thanks to yellow forms
  | 'applied' // simulated
export interface Ese { actual: Count; afterYellow: Count; afterBlue: Count; blue: BlueState; yellowApplied: number; blueApplied: number; yellowUnused: number }

/**
 * ESE simulation, overall only. Yellow first (credited about a week before exams), then blue.
 * Blue needs actual (regular) attendance above 75% and a figure still below 85%.
 */
export function simulateEse(actual: Count, yellowPeriods: number, bluePeriods: number): Ese {
  const y = credit(actual, yellowPeriods)
  const afterYellow = { attended: y.attended, conducted: y.conducted }
  let blue: BlueState
  if (bluePeriods <= 0) blue = 'none'
  else if (actual.conducted === 0) blue = 'nodata'
  else if (meets(afterYellow, ESE_TARGET)) blue = 'not-needed'
  else if (actual.attended * 100 > BLUE_FLOOR * actual.conducted) blue = 'applied'
  else if (afterYellow.attended * 100 > BLUE_FLOOR * afterYellow.conducted) blue = 'unclear'
  else blue = 'not-eligible'
  const b = blue === 'applied' ? credit(afterYellow, bluePeriods) : { ...afterYellow, applied: 0 }
  return { actual, afterYellow, afterBlue: { attended: b.attended, conducted: b.conducted }, blue, yellowApplied: y.applied, blueApplied: b.applied, yellowUnused: y.unused }
}

/** Default "expected" attendance: keep up the current rate, rounded down. */
export const atCurrentRate = (c: Count, remaining: number): number =>
  c.conducted === 0 ? remaining : Math.floor((remaining * c.attended) / c.conducted)

export function project(c: Count, remaining: number, expected: number) {
  const e = Math.max(0, Math.min(expected, remaining))
  return { best: add(c, remaining, 0), expected: add(c, e, remaining - e), worst: add(c, 0, remaining) }
}

/** Of `remaining` classes, the fewest to attend to finish at the target; null if out of reach. */
export function mustAttend(c: Count, remaining: number, target: number): number | null {
  const need = Math.ceil((target * (c.conducted + remaining)) / 100) - c.attended
  return need > remaining ? null : Math.max(0, need)
}

/** Parse a whole-number field. '' -> null, anything invalid -> NaN. */
export function toCount(s: string): number | null {
  const t = s.trim()
  if (t === '') return null
  if (!/^\d{1,4}$/.test(t)) return NaN
  return Number(t)
}

/* ---------- Forms-aware bunk maths. One form = one period. ---------- */

export interface Periods { yellow: number; blue: number }

/**
 * Final figures if `attend` more classes are attended and `miss` more are missed.
 * Forms cover classes ALREADY missed, so their credit is capped by today's absences.
 */
export function outcome(actual: Count, forms: Periods, attend = 0, miss = 0): Ese {
  const absences = actual.conducted - actual.attended
  const yellow = Math.min(forms.yellow, absences)
  const blue = Math.min(forms.blue, absences - yellow)
  return simulateEse(add(actual, attend, miss), yellow, blue)
}

/** Classes that can still be missed in a row, counting any forms that qualify. */
export function bunksNow(actual: Count, forms: Periods, target: number): number {
  let m = 0
  while (m < 10000 && actual.conducted > 0 && meets(outcome(actual, forms, 0, m + 1).afterBlue, target)) m++
  return m
}

/** Classes to attend in a row before the target is met; null if it can't be. */
export function attendToReach(actual: Count, forms: Periods, target: number): number | null {
  if (actual.conducted === 0) return 0
  for (let k = 0; k <= 10000; k++) if (meets(outcome(actual, forms, k, 0).afterBlue, target)) return k
  return null
}

/** Estimate: of `more` further classes, the most that can be missed and still finish at the target. */
export function bunksOfUpcoming(actual: Count, forms: Periods, target: number, more: number): number | null {
  for (let m = more; m >= 0; m--) if (meets(outcome(actual, forms, more - m, m).afterBlue, target)) return m
  return null
}
