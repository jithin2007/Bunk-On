import { useState } from 'react'
import { countError, courseError, courseSum, filledCourses, isBlank, newCourse, type Course, type Data } from '../state'
import { Button, Card, Field, plural } from '../ui'

/** Manual entry and the post-upload check are the same screen. */
export default function Editor({ data, set, onNext }: { data: Data; set: (p: Partial<Data>) => void; onNext: () => void }) {
  const [tried, setTried] = useState(false)
  const pdf = data.source === 'pdf'
  const update = (id: string, p: Partial<Course>) => set({ courses: data.courses.map((c) => (c.id === id ? { ...c, ...p, flags: [] } : c)) })
  const filled = filledCourses(data)
  const hasOverall = !!(data.conducted.trim() || data.attended.trim())
  const overallErr = hasOverall ? countError(data.attended, data.conducted) : null
  const rowsOk = filled.every((c) => !courseError(c, filled))
  const rows = courseSum(data)
  const mismatch = hasOverall && !overallErr && rowsOk && filled.length > 0 && (rows.attended !== Number(data.attended) || rows.conducted !== Number(data.conducted))
  const flagged = data.courses.filter((c) => c.flags.length).length
  const nothing = !hasOverall && (!filled.length || courseSum(data).conducted === 0)
  const problem = overallErr || !rowsOk ? 'Fix the highlighted entries first.' : nothing ? 'Enter your overall numbers, or at least one course with classes held.' : ''

  return (
    <div className="mx-auto max-w-3xl space-y-4 lg:max-w-5xl">
      <div>
        <h1 className="font-display text-4xl leading-none">{pdf ? 'All your courses' : 'Your numbers'}</h1>
        <p className="mt-2 font-medium">{pdf ? `${plural(filled.length, 'course')} saved. Fix, add or remove any of them.` : 'Overall alone is enough. Add courses if you want the 75% check for each.'}</p>
      </div>
      {(data.warnings.length > 0 || flagged > 0) && (
        <div role="alert" className="rounded-2xl border-[2.5px] border-ink bg-yellow p-4 font-bold">
          {data.warnings.map((w) => <p key={w}>{w}</p>)}
          {flagged > 0 && <p>{plural(flagged, 'course')} below {flagged === 1 ? 'needs' : 'need'} a closer look.</p>}
        </div>
      )}
      <Card className="!bg-purple text-white">
        <h2 className="font-display text-2xl">Overall</h2>
        <div className="mt-2 grid grid-cols-2 gap-3 [&_input]:text-ink">
          <Field numeric label="Classes conducted" value={data.conducted} invalid={!!overallErr && tried} onChange={(v) => set({ conducted: v })} />
          <Field numeric label="Classes attended" value={data.attended} invalid={!!overallErr && tried} onChange={(v) => set({ attended: v })} />
        </div>
        {overallErr && tried && <p className="mt-2 font-bold text-yellow">{overallErr}</p>}
        {!hasOverall && filled.length > 0 && rowsOk && <p className="mt-2 font-medium">Left empty, so we’ll add up your courses: {rows.attended} of {rows.conducted}.</p>}
        {mismatch && <p className="mt-2 font-medium">Your courses add up to {rows.attended} of {rows.conducted}. The overall figures above are what we’ll use for ESE.</p>}
      </Card>

      {data.courses.length > 0 && <h2 className="font-display text-2xl">Courses</h2>}
      <div className="grid items-start gap-4 md:grid-cols-2">
      {data.courses.map((c, i) => {
        const err = !isBlank(c) && tried ? courseError(c, filled) : null
        return (
          <Card key={c.id} className={c.flags.length ? '!bg-yellow' : ''}>
            <Field label={`Course ${i + 1}${c.type ? `, ${c.type.toLowerCase()}` : ''}${c.code ? ` (${c.code})` : ''}`} value={c.name} placeholder="Course name" onChange={(v) => update(c.id, { name: v })} />
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Field numeric label="Conducted" value={c.conducted} invalid={!!err && !!countError(c.attended, c.conducted)} onChange={(v) => update(c.id, { conducted: v })} />
              <Field numeric label="Attended" value={c.attended} invalid={!!err && !!countError(c.attended, c.conducted)} onChange={(v) => update(c.id, { attended: v })} />
            </div>
            {c.flags.map((f) => <p key={f} className="mt-2 font-bold">{f}</p>)}
            {err && <p className="mt-2 rounded-lg bg-red px-3 py-1 font-bold">{err}</p>}
            <button type="button" className="mt-1 min-h-11 font-bold underline underline-offset-4" aria-label={`Remove ${c.name || `course ${i + 1}`}`} onClick={() => set({ courses: data.courses.filter((x) => x.id !== c.id) })}>Remove course</button>
          </Card>
        )
      })}
      </div>
      <Button tone="paper" className="w-full" onClick={() => set({ courses: [...data.courses, newCourse()] })}>Add a course</Button>

      {tried && problem && <p role="alert" className="rounded-2xl border-[2.5px] border-ink bg-red p-3 font-bold">{problem}</p>}
      <Button className="w-full" onClick={() => { setTried(true); if (!problem) onNext() }}>Save and continue</Button>
    </div>
  )
}
