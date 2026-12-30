import { describe, expect, it } from 'vitest'
import { parseReport, type Word } from './reportParser'

// Synthetic data laid out like a Knowledge Pro report. No real student data.
const X = [39, 68, 236, 315, 374, 433, 492]
const row = (y: number, cells: (string | null)[]): Word[] =>
  cells.flatMap((t, i) => (t ? [{ text: t, x: X[i], y, w: t.length * 4.6, h: 8 }] : []))
const head = row(100, ['Sl.No', 'Subject Name', 'Attendance Type', 'Conducted', 'Present', 'Absent', 'Percentage'])
const total = (y: number, c: number, p: number, pct: string) => [
  { text: 'Total', x: 164, y, w: 22, h: 8 }, ...row(y, [null, null, null, String(c), String(p), String(c - p)]),
  { text: 'Total Percentage', x: 227, y: y + 18, w: 73, h: 8 }, { text: pct, x: 492, y: y + 18, w: 23, h: 8 },
]
const sample = [
  { text: 'Name : SOMEBODY', x: 36, y: 60, w: 90, h: 8 }, ...head,
  ...row(118, ['1', 'ENGLISH - II', 'Practical', '20', '18', '2', '90.00']),
  ...row(136, ['2', 'OPERATING SYSTEMS', 'Theory', '40', '29', '11', '72.50']),
  ...row(150, [null, 'LAB']),
  ...row(168, ['3', 'ROBOTICS', 'Extra Curricular', '0', '0', '0', '0.00']),
  ...total(186, 60, 47, '78.33'),
  { text: '* Value added courses not included', x: 36, y: 230, w: 126, h: 6 },
]

describe('Knowledge Pro parser', () => {
  it('reads rows, wrapped names, zero rows and totals', () => {
    const r = parseReport([sample])
    expect(r.courses.map((c) => [c.name, c.type, c.attended, c.conducted])).toEqual([
      ['English - II', 'Practical', 18, 20],
      ['Operating Systems Lab', 'Theory', 29, 40],
      ['Robotics', 'Extra Curricular', 0, 0],
    ])
    expect(r.overall).toEqual({ conducted: 60, attended: 47, percentage: 78.33 })
    expect(r.warnings).toEqual([])
    expect(r.courses.every((c) => c.flags.length === 0)).toBe(true)
    expect(JSON.stringify(r)).not.toMatch(/somebody/i)
  })
  it('handles pages, a repeated-free header and a name wrapping across the break', () => {
    const r = parseReport([
      [...head, ...row(780, ['1', 'DIGITAL SYSTEMS AND', 'Theory', '10', '9', '1', '90.00'])],
      [...row(30, [null, 'ARCHITECTURE']), ...row(48, ['2', 'MATHS', 'Theory', '10', '8', '2', '80.00']), ...total(70, 20, 17, '85.00')],
    ])
    expect(r.courses.map((c) => c.name)).toEqual(['Digital Systems and Architecture', 'Maths'])
    expect(r.warnings).toEqual([])
  })
  it('flags inconsistent and missing values instead of guessing', () => {
    const r = parseReport([[...head, ...row(118, ['1', 'PHYSICS', 'Theory', '20', '18', '5', '90.00']), ...row(136, ['2', 'CHEM', 'Theory', '20', null, null, '90.00']), ...total(160, 99, 90, '90.91')]])
    expect(r.courses[0].flags.join()).toMatch(/does not equal/)
    expect(r.courses[1].attended).toBeNull()
    expect(r.warnings.join()).toMatch(/add up/)
  })
  it('keeps a course whose numbers are unreadable, and repairs OCR roman numerals', () => {
    const r = parseReport([[...head, ...row(118, ['1', 'ENGLISH - lll', 'Theory', '10', '9', '1', '90.00']), ...row(136, ['2', 'ROBOTICS', 'Extra Curricular'])]])
    expect(r.courses[0].name).toBe('English - III')
    expect(r.courses[1]).toMatchObject({ name: 'Robotics', conducted: null, attended: null })
    expect(r.courses[1].flags.length).toBeGreaterThan(0)
  })
  it('works without a header row, and returns nothing for unrelated documents', () => {
    const r = parseReport([[...row(118, ['1', 'PHYSICS', 'Theory', '20', '18', '2', '90.00'])]])
    expect(r.courses[0]).toMatchObject({ name: 'Physics', attended: 18, conducted: 20 })
    expect(parseReport([[{ text: 'Invoice 2024 total due', x: 0, y: 0, w: 90, h: 8 }]]).courses).toEqual([])
  })
})
