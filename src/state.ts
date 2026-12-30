import { toCount, sum, type Count } from './lib/attendance'

export interface Course { id: string; name: string; code: string; type: string; conducted: string; attended: string; flags: string[] }
export interface Data {
  source: 'pdf' | 'manual'
  reportDate: string // when Knowledge Pro generated the PDF, if known
  checkedOn: string // when the student last confirmed any numbers
  courses: Course[]
  conducted: string
  attended: string
  warnings: string[]
  // One form = one period.
  yellow: string
  blue: string
  courseYellow: Record<string, string>
  target: string
  courseTarget: Record<string, string>
  more: Record<string, string> // assumed upcoming classes, keyed by course id or 'all'
}

export const uid = () => Math.random().toString(36).slice(2, 9)
export const newCourse = (): Course => ({ id: uid(), name: '', code: '', type: '', conducted: '', attended: '', flags: [] })
export const emptyData = (): Data => ({ source: 'manual', reportDate: '', checkedOn: '', courses: [], conducted: '', attended: '', warnings: [], yellow: '', blue: '', courseYellow: {}, target: '', courseTarget: {}, more: {} })

export const isBlank = (c: Course) => !c.name.trim() && !c.conducted.trim() && !c.attended.trim()

export function countError(attended: string, conducted: string): string | null {
  const a = toCount(attended), c = toCount(conducted)
  if (Number.isNaN(a) || Number.isNaN(c)) return 'Use whole numbers only, like 42.'
  if (a === null || c === null) return 'Enter both conducted and attended.'
  if (a > c) return 'Attended can’t be more than conducted.'
  return null
}

export function courseError(c: Course, all: Course[]): string | null {
  if (!c.name.trim()) return 'Give this course a name.'
  const key = (x: Course) => `${x.name.trim()}|${x.type}`.toLowerCase()
  if (all.some((o) => o.id !== c.id && key(o) === key(c))) return 'This course is listed twice. Rename or remove one.'
  return countError(c.attended, c.conducted)
}

export const countOf = (c: { attended: string; conducted: string }): Count => ({ attended: Number(c.attended), conducted: Number(c.conducted) })
export const filledCourses = (d: Data) => d.courses.filter((c) => !isBlank(c))
export const courseSum = (d: Data) => sum(filledCourses(d).filter((c) => !countError(c.attended, c.conducted)).map(countOf))

/** Typed overall figures, or the sum of the courses when both are left empty. */
export const overallFields = (d: Data) => {
  if (d.conducted.trim() || d.attended.trim()) return { conducted: d.conducted, attended: d.attended }
  const s = courseSum(d)
  return { conducted: String(s.conducted), attended: String(s.attended) }
}

/** '' means the default. Returns null when what was typed isn't a usable percentage. */
export function targetOf(typed: string | undefined, fallback: number): number | null {
  if (!typed?.trim()) return fallback
  const n = toCount(typed)
  return n === null || Number.isNaN(n) || n < 1 || n > 99 ? null : n
}
