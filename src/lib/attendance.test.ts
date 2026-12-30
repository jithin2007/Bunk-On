import { describe, expect, it } from 'vitest'
import * as A from './attendance'
const c = (attended: number, conducted: number) => ({ attended, conducted })

describe('thresholds', () => {
  it('MSE boundary at exactly 75%', () => {
    expect(A.meets(c(75, 100), A.MSE_TARGET)).toBe(true)
    expect(A.meets(c(3, 4), 75)).toBe(true)
    expect(A.meets(c(74, 100), 75)).toBe(false)
    expect(A.canMiss(c(3, 4), 75)).toBe(0)
  })
  it('ESE boundary at exactly 85%', () => {
    expect(A.meets(c(17, 20), A.ESE_TARGET)).toBe(true)
    expect(A.canMiss(c(17, 20), 85)).toBe(0)
    expect(A.meets(c(849, 1000), 85)).toBe(false)
  })
  it('never shows a failing figure as the target', () => {
    expect(A.formatPct(c(1699, 2000), 85)).toBe('84.9%')
    expect(A.formatPct(c(2999, 4000), 75)).toBe('74.9%')
    expect(A.formatPct(c(393, 422))).toBe('93.1%')
    expect(A.formatPct(c(0, 0))).toBe('–')
  })
})

describe('bunk maths agrees with brute force for every count up to 200', () => {
  for (const t of [75, 85]) it(`target ${t}`, () => {
    for (let n = 1; n <= 200; n++) for (let a = 0; a <= n; a++) {
      let miss = 0
      while (A.meets(c(a, n + miss + 1), t)) miss++
      expect(A.canMiss(c(a, n), t)).toBe(miss)
      let need = 0
      while (!A.meets(c(a + need, n + need), t)) need++
      expect(A.classesNeeded(c(a, n), t)).toBe(need)
    }
  })
  it('zero classes conducted', () => {
    expect(A.canMiss(c(0, 0), 75)).toBe(0)
    expect(A.classesNeeded(c(0, 0), 75)).toBe(0)
    expect(A.level(c(0, 0), 75)).toBe('nodata')
  })
})

describe('forms', () => {
  it('yellow forms are excluded from actual and add only attended periods', () => {
    const r = A.simulateEse(c(80, 100), 6, 0)
    expect(r.actual).toEqual(c(80, 100))
    expect(r.afterYellow).toEqual(c(86, 100))
  })
  it('credits never exceed absences', () => {
    expect(A.credit(c(95, 100), 12)).toMatchObject({ attended: 100, applied: 5, unused: 7 })
  })
  it('blue applies only above 75 and below 85', () => {
    expect(A.simulateEse(c(80, 100), 0, 5)).toMatchObject({ blue: 'applied', afterBlue: c(85, 100) })
    expect(A.simulateEse(c(75, 100), 0, 20).blue).toBe('not-eligible')
    expect(A.simulateEse(c(76, 100), 0, 3).blue).toBe('applied')
    expect(A.simulateEse(c(85, 100), 0, 3).blue).toBe('not-needed')
    expect(A.simulateEse(c(80, 100), 5, 3).blue).toBe('not-needed')
    expect(A.simulateEse(c(73, 100), 5, 10)).toMatchObject({ blue: 'unclear', afterBlue: c(78, 100) })
  })
  it('ESE ignores individual courses', () => {
    const total = A.sum([c(10, 20), c(90, 90)])
    expect(A.meets(total, 85)).toBe(true)
  })
})

describe('projection and input', () => {
  it('best, expected, worst without touching actual', () => {
    const now = c(30, 40)
    expect(A.project(now, 10, 8)).toEqual({ best: c(40, 50), expected: c(38, 50), worst: c(30, 50) })
    expect(now).toEqual(c(30, 40))
  })
  it('fewest to attend', () => {
    expect(A.mustAttend(c(30, 40), 20, 75)).toBe(15)
    expect(A.mustAttend(c(10, 40), 4, 85)).toBeNull()
  })
  it('rejects bad numbers', () => {
    expect(A.toCount('')).toBeNull()
    for (const s of ['-1', '2.5', 'abc', '1e3']) expect(A.toCount(s)).toBeNaN()
    expect(A.isValid(c(5, 4))).toBe(false)
  })
})

describe('forms-aware bunks', () => {
  const none = { yellow: 0, blue: 0 }
  it('matches the plain formula without forms', () => {
    expect(A.bunksNow(c(393, 422), none, 85)).toBe(A.canMiss(c(393, 422), 85))
    expect(A.attendToReach(c(80, 100), none, 85)).toBe(A.classesNeeded(c(80, 100), 85))
  })
  it('counts forms, but drops blue once attendance would no longer be above 75%', () => {
    expect(A.bunksNow(c(80, 100), { yellow: 0, blue: 10 }, 85)).toBe(5)
    expect(A.outcome(c(80, 100), { yellow: 0, blue: 10 }, 0, 7).blue).toBe('not-eligible')
  })
  it('never credits forms against classes not yet missed', () => {
    expect(A.outcome(c(95, 100), { yellow: 20, blue: 0 }, 0, 10).afterBlue).toEqual(c(100, 110))
  })
  it('estimates over upcoming classes', () => {
    expect(A.bunksOfUpcoming(c(30, 40), none, 75, 20)).toBe(5)
    expect(A.bunksOfUpcoming(c(10, 40), none, 85, 4)).toBeNull()
  })
})
