import { App as Native } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { useEffect, useState } from 'react'
import Editor from './components/Editor'
import { Check, Choose, CourseList, Result, Setup } from './components/Flow'
import Landing from './components/Landing'
import Upload from './components/Upload'
import { emptyData, newCourse, uid, type Data } from './state'
import type { ReadResult } from './lib/pdf'

type Screen = 'home' | 'upload' | 'edit' | 'choose' | 'courses' | 'setup' | 'check' | 'result'
interface Saved { data: Data; screen: Screen; scope: string }
const KEY = 'bunkon:v2'
const hot = (window as any).claude?.hot

const hasNumbers = (d: Data) => !!d.conducted || d.courses.some((c) => c.conducted)

/** Only counts, course names and your choices are remembered, on this device. Never the report itself. */
function load(): Saved | null {
  try {
    const now = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (now?.data?.courses) return { ...now, data: { ...emptyData(), ...now.data } }
    // carry over numbers saved by the first version
    const old = JSON.parse(localStorage.getItem('bunkon:v1') ?? 'null')?.data
    if (!old?.courses) return null
    const { source, courses, conducted, attended } = old
    return { data: { ...emptyData(), source, courses, conducted, attended }, screen: 'choose', scope: 'all' }
  } catch {
    return null
  }
}

/** Where to reopen: straight back to where you were, never the landing page if numbers exist. */
function resume(s: Saved | null): Screen {
  if (!s || !hasNumbers(s.data)) return 'home'
  if (s.screen === 'home' || s.screen === 'upload' || s.screen === 'edit') return 'choose'
  if (s.scope !== 'all' && !s.data.courses.some((c) => c.id === s.scope)) return 'choose'
  return s.screen
}

export default function App({ restored }: { restored?: Saved }) {
  const [saved] = useState(() => restored ?? load())
  const [data, setData] = useState<Data>(saved?.data ?? emptyData())
  const [screen, setScreen] = useState<Screen>(() => resume(saved))
  const [scope, setScope] = useState(saved?.scope ?? 'all')
  const started = hasNumbers(data)
  const set = (p: Partial<Data>) => setData((d) => ({ ...d, ...p }))

  useEffect(() => {
    try {
      if (started) {
        const saved = JSON.stringify({ data, screen, scope })
        localStorage.setItem(KEY, saved)
        if (Capacitor.isNativePlatform()) Preferences.set({ key: KEY, value: saved })
      }
    } catch { /* storage is a convenience only */ }
    hot?.snapshot?.(() => ({ data, screen, scope }))
  }, [data, screen, scope, started])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  // Android's back button steps back a screen instead of closing the app.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const listener = Native.addListener('backButton', () => {
      const previous: Record<Screen, Screen | null> = {
        home: null, choose: null, upload: started ? 'choose' : 'home', edit: started ? 'choose' : 'home',
        courses: 'choose', setup: scope === 'all' ? 'choose' : 'courses', check: 'setup', result: scope === 'all' ? 'choose' : 'courses',
      }
      const to = previous[screen]
      if (to) setScreen(to)
      else Native.exitApp()
    })
    return () => {
      listener.then((l) => l.remove())
    }
  }, [screen, scope, started])

  function manual() {
    if (!started) setData({ ...emptyData(), courses: [newCourse()] })
    setScreen('edit')
  }
  function fromReport(r: ReadResult) {
    const str = (n: number | null) => (n === null ? '' : String(n))
    setData({
      ...emptyData(),
      source: 'pdf',
      reportDate: r.reportDate,
      target: data.target,
      warnings: r.warnings,
      conducted: str(r.overall.conducted),
      attended: str(r.overall.attended),
      courses: r.courses.map((c) => ({ id: uid(), name: c.name, code: c.code, type: c.type, conducted: str(c.conducted), attended: str(c.attended), flags: c.flags })),
    })
    setScreen('choose')
  }
  function clear() {
    try {
      localStorage.removeItem(KEY)
      localStorage.removeItem('bunkon:v1')
      if (Capacitor.isNativePlatform()) Preferences.remove({ key: KEY })
    } catch { /* nothing to remove */ }
    setData(emptyData())
    setScreen('home')
  }
  const open = (id: string) => { setScope(id); setScreen('setup') }
  const step = { scope, data, set }

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-4 pb-[calc(2.5rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] pt-[max(1rem,var(--safe-area-inset-top,env(safe-area-inset-top,0px)))]">
      <header className="mb-5">
        <button type="button" onClick={() => setScreen(started ? 'choose' : 'home')} aria-label="Bunk On, home" className="press -rotate-2 rounded-xl bg-lime px-3 py-1 font-display text-2xl">BUNK ON</button>
      </header>
      <main>
        {screen === 'home' && <Landing onUpload={() => setScreen('upload')} onManual={manual} />}
        {screen === 'upload' && <Upload onDone={fromReport} onManual={manual} />}
        {screen === 'edit' && <Editor data={data} set={set} onNext={() => setScreen('choose')} />}
        {screen === 'choose' && <Choose data={data} onOverall={() => open('all')} onCourses={() => setScreen('courses')} onEdit={() => setScreen('edit')} onUpload={() => setScreen('upload')} />}
        {screen === 'courses' && <CourseList data={data} onPick={open} onBack={() => setScreen('choose')} />}
        {screen === 'setup' && <Setup key={scope} {...step} onBack={() => setScreen(scope === 'all' ? 'choose' : 'courses')} onNext={() => setScreen('check')} />}
        {screen === 'check' && <Check {...step} onBack={() => setScreen('setup')} onNext={() => setScreen('result')} />}
        {screen === 'result' && <Result key={scope} {...step} onBack={() => setScreen(scope === 'all' ? 'choose' : 'courses')} onSetup={() => setScreen('setup')} onCheck={() => setScreen('check')} />}
      </main>
      <footer className="mt-12 text-sm">
        <p>Made for CHRIST students. Not an official university app. Your report stays on your device.</p>
        {started && <button type="button" className="min-h-11 font-bold underline" onClick={clear}>Clear my saved numbers</button>}
      </footer>
    </div>
  )
}
