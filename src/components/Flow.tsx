import { useState, type ReactNode } from 'react'
import { BLUE_FLOOR, ESE_TARGET, MSE_TARGET, attendToReach, bunksNow, bunksOfUpcoming, canMiss, formatPct, level, meets, outcome, toCount, type Count, type Ese, type Periods } from '../lib/attendance'
import { countError, countOf, courseSum, filledCourses, overallFields, targetOf, type Course, type Data } from '../state'
import { Button, Card, Chip, Field, Meter, Stepper, plural } from '../ui'
import { Backpack, Sleeper, Star } from '../art'

export type Scope = string // 'all' or a course id
type Set = (p: Partial<Data>) => void

export const today = () => new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div>
    <h1 className="font-display text-4xl leading-none">{children}</h1>
    {sub && <p className="mt-2 font-medium">{sub}</p>}
  </div>
)

export function Choose({ data, onOverall, onCourses, onEdit, onUpload }: { data: Data; onOverall: () => void; onCourses: () => void; onEdit: () => void; onUpload: () => void }) {
  const has = filledCourses(data).length > 0
  const saved = data.checkedOn ? `Saved on this device. Last checked ${data.checkedOn}.` : data.reportDate ? `Saved on this device. Report dated ${data.reportDate}.` : 'Saved on this device.'
  return (
    <div className="mx-auto max-w-xl space-y-4 lg:max-w-4xl">
      <Title sub={saved}>What are we checking?</Title>
      <div className="grid gap-4 lg:grid-cols-2">
      <button type="button" onClick={onOverall} className="press flex w-full items-center gap-4 rounded-3xl bg-purple p-5 text-left text-white">
        <Sleeper className="w-28 shrink-0 rounded-2xl bg-blue" />
        <span><span className="block font-display text-3xl">Overall</span><span className="font-medium">All courses together, for end-sems.</span></span>
      </button>
      <button type="button" onClick={onCourses} disabled={!has} className="press flex w-full items-center gap-4 rounded-3xl bg-lime p-5 text-left">
        <span className="grid w-28 shrink-0 place-items-center"><Backpack className="w-20" /></span>
        <span><span className="block font-display text-3xl">Course wise</span><span className="font-medium">{has ? 'One course at a time, for mid-sems.' : 'Add courses first to use this.'}</span></span>
      </button>
      </div>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button small tone="paper" onClick={onEdit}>Edit all courses</Button>
        <Button small tone="yellow" onClick={onUpload}>Upload a newer report</Button>
      </div>
    </div>
  )
}

export function CourseList({ data, onPick, onBack }: { data: Data; onPick: (id: string) => void; onBack: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-3 md:max-w-5xl">
      <Back onClick={onBack} />
      <Title sub="Tap one. The tags compare each course with the usual 75%.">Pick a course</Title>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {filledCourses(data).map((c) => {
        const bad = !!countError(c.attended, c.conducted)
        const n = countOf(c)
        const l = bad ? 'nodata' : level(n, MSE_TARGET)
        return (
          <button key={c.id} type="button" onClick={() => onPick(c.id)} className="press flex w-full items-center justify-between gap-3 rounded-2xl bg-white p-4 text-left">
            <span className="min-w-0"><b className="block">{c.name || 'Unnamed course'}</b><span className="text-sm">{c.type}</span></span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-2xl">{bad ? '?' : formatPct(n, MSE_TARGET)}</span>
              <Chip level={l}>{bad || c.flags.length ? 'Check numbers' : l === 'below' ? 'Below 75%' : l === 'close' ? 'Close' : l === 'safe' ? 'Safe' : 'No classes'}</Chip>
            </span>
          </button>
        )
      })}
      </div>
    </div>
  )
}

const Back = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} className="min-h-11 font-bold underline underline-offset-4">Back</button>
)

interface StepProps { scope: Scope; data: Data; set: Set; onBack: () => void; onNext: () => void }
const courseOf = (data: Data, scope: Scope): Course | undefined => data.courses.find((c) => c.id === scope)

function settings(data: Data, scope: Scope) {
  const all = scope === 'all'
  const fallback = all ? ESE_TARGET : MSE_TARGET
  const typed = all ? data.target : data.courseTarget[scope] ?? ''
  const y = all ? data.yellow : data.courseYellow[scope] ?? ''
  const b = all ? data.blue : ''
  const valid = (s: string) => !Number.isNaN(toCount(s))
  return { all, fallback, typed, y, b, target: targetOf(typed, fallback), formsOk: valid(y) && valid(b), forms: { yellow: toCount(y) || 0, blue: toCount(b) || 0 } as Periods }
}

export function Setup({ scope, data, set, onBack, onNext }: StepProps) {
  const s = settings(data, scope)
  const course = courseOf(data, scope)
  const [custom, setCustom] = useState(s.typed !== '' && Number(s.typed) !== s.fallback)
  const putTarget = (v: string) => set(s.all ? { target: v } : { courseTarget: { ...data.courseTarget, [scope]: v } })
  const putYellow = (v: string) => set(s.all ? { yellow: v } : { courseYellow: { ...data.courseYellow, [scope]: v } })
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Back onClick={onBack} />
      <Title sub={s.all ? undefined : 'Attendance carries marks, so you may want to aim above the minimum.'}>{s.all ? 'Overall' : course?.name}</Title>
      <Card>
        <h2 className="mb-3 font-display text-2xl">What percentage are you aiming for?</h2>
        <div className="grid grid-cols-2 gap-3">
          <Button small tone={custom ? 'paper' : 'purple'} aria-pressed={!custom} onClick={() => { setCustom(false); putTarget('') }}>{s.fallback}% minimum</Button>
          <Button small tone={custom ? 'purple' : 'paper'} aria-pressed={custom} onClick={() => setCustom(true)}>Another number</Button>
        </div>
        {custom && <div className="mt-3"><Field numeric max={2} label="My target %" value={s.typed} invalid={s.target === null} onChange={putTarget} /></div>}
        {s.target === null && <p role="alert" className="mt-2 font-bold">Enter a whole number from 1 to 99.</p>}
        {s.target !== null && s.target < s.fallback && <p className="mt-2 rounded-xl bg-yellow px-3 py-2 font-bold">That’s under the {s.fallback}% you need for {s.all ? 'end-sems' : 'mid-sems'}.</p>}
      </Card>
      <Card className="!bg-yellow">
        <Field numeric label={s.all ? 'Total yellow forms, all courses' : 'Yellow forms for this course'} placeholder="0" value={s.y} invalid={Number.isNaN(toCount(s.y))} onChange={putYellow} />
        <p className="mt-2 text-sm font-medium">1 form = 1 period. Leave out any already added to your attendance.</p>
      </Card>
      {s.all && (
        <Card className="!bg-blue text-white [&_input]:text-ink">
          <Field numeric label="Total blue (medical) forms" placeholder="0" value={s.b} invalid={Number.isNaN(toCount(s.b))} onChange={(v) => set({ blue: v })} />
          <p className="mt-2 text-sm font-medium">1 form = 1 period. Counted only if you’re above 75% and below 85%.</p>
        </Card>
      )}
      {!s.formsOk && <p role="alert" className="font-bold">Forms must be a whole number.</p>}
      <Button className="w-full" disabled={s.target === null || !s.formsOk} onClick={onNext}>Next: check my numbers</Button>
    </div>
  )
}

/** Last look before any calculation: the report may be out of date. */
export function Check({ scope, data, set, onBack, onNext }: StepProps) {
  const course = courseOf(data, scope)
  const fields = course ?? overallFields(data)
  const err = countError(fields.attended, fields.conducted)
  const sumNow = courseSum(data)
  const differs = !course && !err && filledCourses(data).length > 0 && (sumNow.attended !== Number(fields.attended) || sumNow.conducted !== Number(fields.conducted))
  const put = (p: { conducted?: string; attended?: string }) =>
    course
      ? set({ courses: data.courses.map((c) => (c.id === course.id ? { ...c, ...p } : c)) })
      : set({ conducted: fields.conducted, attended: fields.attended, ...p })
  const notes = course ? course.flags : data.warnings

  function confirm() {
    if (course) set({ checkedOn: today(), courses: data.courses.map((c) => (c.id === course.id ? { ...c, flags: [] } : c)) })
    else set({ checkedOn: today(), conducted: fields.conducted, attended: fields.attended, warnings: [] })
    onNext()
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Back onClick={onBack} />
      <Title sub={course ? course.name : 'All courses together'}>Still correct?</Title>
      <p className="rounded-2xl border-[2.5px] border-ink bg-yellow p-4 font-bold">
        {data.source === 'pdf' ? `Your report${data.reportDate ? ` is dated ${data.reportDate} and` : ''} may be old. ` : ''}
        If more classes have happened since, update both numbers now.
      </p>
      {notes.map((n) => <p key={n} role="alert" className="rounded-2xl border-[2.5px] border-ink bg-red p-3 font-bold">{n}</p>)}
      <Card>
        <div className="grid grid-cols-2 gap-3">
          <Field numeric label="Classes conducted" value={fields.conducted} invalid={!!err} onChange={(v) => put({ conducted: v })} />
          <Field numeric label="Classes attended" value={fields.attended} invalid={!!err} onChange={(v) => put({ attended: v })} />
        </div>
        {err && <p className="mt-2 font-bold">{err}</p>}
        {differs && (
          <div className="mt-3">
            <p className="font-medium">Your courses add up to {sumNow.attended} of {sumNow.conducted}.</p>
            <Button small tone="paper" onClick={() => put({ conducted: String(sumNow.conducted), attended: String(sumNow.attended) })}>Use the course total</Button>
          </div>
        )}
      </Card>
      <Button className="w-full" disabled={!!err} onClick={confirm}>Yes, calculate</Button>
    </div>
  )
}

function formNotes(ese: Ese, forms: Periods, actual: Count) {
  const notes: { ok: boolean; text: string }[] = []
  const absences = actual.conducted - actual.attended
  if (forms.yellow) notes.push({ ok: true, text: `${plural(ese.yellowApplied, 'yellow form')} counted, assuming the university credits ${ese.yellowApplied === 1 ? 'it' : 'them'}.` })
  if (forms.yellow > absences) notes.push({ ok: false, text: `You’ve only missed ${plural(absences, 'class')}, so ${plural(forms.yellow - absences, 'yellow form')} can’t be used.` })
  if (forms.blue) {
    const n = plural(forms.blue, 'blue form')
    const why: Record<string, string> = {
      'not-needed': `Blue forms not applied: you’re already at ${ESE_TARGET}% or more, so they don’t qualify.`,
      'not-eligible': `Blue forms cannot be applied: your attendance (${formatPct(actual, BLUE_FLOOR)}) isn’t above ${BLUE_FLOOR}%.`,
      unclear: `Blue forms not applied: you’re above ${BLUE_FLOOR}% only after yellow forms. Ask your class teacher if that qualifies.`,
      nodata: 'Blue forms not applied: no classes held yet.',
    }
    if (ese.blue === 'applied') {
      notes.push({ ok: true, text: `${plural(ese.blueApplied, 'blue form')} counted, assuming approval.` })
      if (ese.blueApplied < forms.blue) notes.push({ ok: false, text: `Only ${ese.blueApplied} of ${n} can be used: there are no more missed classes to cover.` })
    } else notes.push({ ok: false, text: why[ese.blue] ?? '' })
  }
  return notes
}

export function Result({ scope, data, set, onBack, onSetup, onCheck }: { scope: Scope; data: Data; set: Set; onBack: () => void; onSetup: () => void; onCheck: () => void }) {
  const s = settings(data, scope)
  const course = courseOf(data, scope)
  const actual = countOf(course ?? overallFields(data))
  const target = s.target ?? s.fallback
  const { forms } = s
  const [sim, setSim] = useState({ miss: 0, attend: 0 })

  const none = actual.conducted === 0
  const ese = outcome(actual, forms)
  const final = ese.afterBlue
  const ok = meets(final, target)
  const bunks = bunksNow(actual, forms, target)
  const need = attendToReach(actual, forms, target)
  const hasForms = forms.yellow + forms.blue > 0
  const lv = level(final, target)

  const moreTyped = data.more[scope] ?? ''
  const more = toCount(moreTyped)
  const guess = more !== null && !Number.isNaN(more) && !none ? bunksOfUpcoming(actual, forms, target, more) : undefined
  const after = sim.miss + sim.attend > 0 ? outcome(actual, forms, sim.attend, sim.miss) : null

  return (
    <div className="mx-auto max-w-xl space-y-4 lg:max-w-5xl">
      <Back onClick={onBack} />
      <Title sub={`Aiming for ${target}%. Based on ${actual.attended} attended of ${actual.conducted}.`}>{course?.name ?? 'Overall'}</Title>

      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
      <div className="space-y-4">
      <div className="ticket overflow-hidden rounded-3xl border-[2.5px] border-ink">
        <div className={`relative p-5 ${none ? 'bg-white' : ok ? 'bg-lime' : 'bg-yellow'}`}>
          <p className="font-bold">{none ? 'No classes held yet' : ok ? 'You can bunk' : need === null ? 'Out of reach' : 'Attend the next'}</p>
          <p className="font-display text-[7rem] leading-[0.95]">{none || need === null ? '–' : ok ? bunks : need}</p>
          <p className="max-w-[18rem] font-bold">{none ? 'Nothing to calculate yet.' : ok ? `${bunks === 1 ? 'class' : 'classes'} right now and stay at ${target}%.` : `classes in a row to reach ${target}%. No bunks until then.`}</p>
          <Star className="absolute right-4 top-4 w-10 rotate-12" fill="#873EFF" />
        </div>
        <div className="border-t-[2.5px] border-dashed border-ink bg-purple p-5 text-white">
          <p className="font-bold">{hasForms ? 'Attendance with eligible forms' : 'Attendance'}</p>
          <p className="font-display text-6xl leading-none">{formatPct(final, target)}</p>
          {hasForms && <p className="font-medium">Without forms: {formatPct(actual, target)}{!none && (meets(actual, target) ? `, ${plural(canMiss(actual, target), 'bunk')}` : ', under target')}</p>}
          <div className="mt-2 rounded-2xl bg-paper px-3 pb-3 pt-1 text-ink"><Meter tall count={final} target={target} level={lv} /></div>
          <p className="mt-3 text-ink"><Chip level={lv}>{none ? 'No classes yet' : s.all ? (meets(final, ESE_TARGET) ? 'ESE: meets 85% (calculated)' : 'ESE: below 85% (calculated)') : meets(final, MSE_TARGET) ? 'MSE: meets 75% (calculated)' : 'MSE: below 75% (calculated)'}</Chip></p>
        </div>
      </div>

      {formNotes(ese, forms, actual).map((n) => (
        <p key={n.text} className={`rounded-2xl border-[2.5px] border-ink p-3 font-bold ${n.ok ? 'bg-white' : 'bg-red'}`}>{n.text}</p>
      ))}
      {s.all && <p className="text-sm font-bold">Each course also has its own 75% limit for mid-sems. Check “Course wise” before skipping one course a lot.</p>}

      </div>
      <div className="space-y-4">
      <Card className="!bg-blue text-white [&_input]:text-ink">
        <h2 className="font-display text-2xl">Wild guess for the rest of the sem</h2>
        <div className="mt-2"><Field numeric max={3} label="How many more classes do you think will happen?" value={moreTyped} invalid={Number.isNaN(more)} onChange={(v) => set({ more: { ...data.more, [scope]: v } })} /></div>
        {Number.isNaN(more) && <p className="mt-2 font-bold">Use a whole number.</p>}
        {guess !== undefined && more !== null && (
          <div className="mt-3 rounded-2xl border-2 border-ink bg-paper p-4 text-ink">
            {guess === null ? (
              <p className="font-bold">Even attending all {more}, you’d finish under {target}%.</p>
            ) : (
              <>
                <p className="font-bold">You could bunk about</p>
                <p className="font-display text-6xl leading-none">{guess}</p>
                <p className="font-bold">of the next {plural(more, 'class')}, attending the other {more - guess}, and finish at {formatPct(outcome(actual, forms, more - guess, guess).afterBlue, target)}.</p>
                {forms.blue > 0 && outcome(actual, forms, more - guess, guess).blue !== 'applied' && <p className="mt-1 text-sm font-bold">Blue forms aren’t counted in this estimate.</p>}
              </>
            )}
          </div>
        )}
        <p className="mt-3 text-sm font-medium">This is an assumption and may be wrong: classes get rescheduled, added or cancelled.</p>
      </Card>

      <details className="rounded-3xl border-[2.5px] border-ink bg-white p-4" open={sim.miss + sim.attend > 0}>
        <summary className="min-h-8 cursor-pointer font-display text-xl">Try a specific plan</summary>
        <div className="mt-3 space-y-2">
          <Stepper label="Miss" value={sim.miss} onChange={(miss) => setSim({ ...sim, miss })} />
          <Stepper label="Attend" value={sim.attend} onChange={(attend) => setSim({ ...sim, attend })} />
          {after && <p className="font-bold">You’d be at {formatPct(after.afterBlue, target)}, {meets(after.afterBlue, target) ? 'still on target' : `under ${target}%`}{forms.blue > 0 && after.blue !== 'applied' ? ', with no blue forms counted' : ''}.</p>}
        </div>
      </details>

      <div className="flex flex-wrap gap-3">
        <Button small tone="paper" onClick={onCheck}>Update attendance</Button>
        <Button small tone="yellow" onClick={onSetup}>Change target or forms</Button>
      </div>
      </div>
      </div>
      <p className="text-sm">A calculation from the numbers you gave, not a confirmation of eligibility. CHRIST’s records and decisions are final.</p>
    </div>
  )
}
