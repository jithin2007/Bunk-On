import { useState } from 'react'
import { Backpack } from '../art'
import { Button } from '../ui'
import type { ReadResult } from '../lib/pdf'

export default function Upload({ onDone, onManual }: { onDone: (r: ReadResult) => void; onManual: () => void }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)

  async function read(file?: File) {
    if (!file || busy) return
    setError('')
    setBusy('Opening your report…')
    try {
      if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new Error('Choose the PDF you downloaded from eSPro.')
      const { readReport } = await import('../lib/pdf')
      const result = await readReport(file, setBusy)
      if (!result.courses.length) throw new Error('We couldn’t find an attendance table in that file. Try downloading the report again, or continue without uploading.')
      onDone(result)
    } catch (e) {
      const m = (e as Error)?.message
      setError(m && !/fetch|worker|wasm|module/i.test(m) ? m : 'This browser couldn’t run the reader or scanner. Continue without uploading instead.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-4xl leading-none">Drop your report</h1>
      <p className="mt-2 font-medium">It’s read on your device and never sent anywhere.</p>
      <div className="mt-4 rounded-3xl border-[2.5px] border-ink bg-white p-4">
        <h2 className="font-display text-2xl">How to get your report</h2>
        <ol className="mt-2 space-y-2">
          {['Open eSPro and sign in', 'Go to Attendance', 'Open Course Overview', 'Tap Download Report'].map((step, i) => (
            <li key={step} className="flex items-center gap-3 font-bold">
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-lime font-display">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm font-medium">Then choose the downloaded PDF below.</p>
      </div>
      <label
        className={`mt-5 flex cursor-pointer flex-col items-center gap-3 rounded-3xl border-[3px] border-dashed border-ink p-8 text-center focus-within:ring-4 focus-within:ring-purple ${over ? 'bg-lime' : 'bg-yellow'}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]) }}
      >
        <Backpack className={`w-28 ${busy ? 'animate-bounce' : ''}`} />
        <span className="press rounded-2xl bg-purple px-6 py-3 text-lg font-bold text-white" aria-live="polite">{busy || 'Choose PDF'}</span>
        <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={!!busy} onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {error && <p role="alert" className="mt-4 rounded-2xl border-[2.5px] border-ink bg-red p-4 font-bold">{error}</p>}
      <Button tone="paper" className="mt-5 w-full" onClick={onManual}>Continue without uploading</Button>
    </div>
  )
}
