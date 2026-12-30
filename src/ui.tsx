import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { percentage, toCount, type Count, type Level } from './lib/attendance'

const tones = { purple: 'bg-purple text-white', lime: 'bg-lime text-ink', blue: 'bg-blue text-white', yellow: 'bg-yellow text-ink', paper: 'bg-white text-ink' }
export function Button({ tone = 'purple', small, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof tones; small?: boolean }) {
  return <button type="button" {...p} className={`press font-bold ${tones[tone]} ${small ? 'min-h-11 rounded-xl px-4 text-base' : 'min-h-14 rounded-2xl px-6 text-lg'} ${className}`} />
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-3xl border-[2.5px] border-ink bg-white p-4 sm:p-5 ${className}`}>{children}</section>
)

export function Field({ label, value, onChange, numeric, placeholder, invalid, max }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean; placeholder?: string; invalid?: boolean; max?: number }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-bold">{label}</span>
      <input
        className={`h-12 w-full rounded-xl border-2 bg-white px-3 ${numeric ? 'font-display text-2xl' : 'text-base font-medium'} ${invalid ? 'border-red bg-red-soft' : 'border-ink'}`}
        value={value}
        inputMode={numeric ? 'numeric' : 'text'}
        maxLength={max ?? (numeric ? 4 : 80)}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export function Stepper({ label, value, onChange, max = 200 }: { label: string; value: number; onChange: (n: number) => void; max?: number }) {
  const btn = 'press h-11 w-11 shrink-0 rounded-xl bg-white text-2xl font-bold disabled:opacity-35'
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-bold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" className={btn} aria-label={`${label}: one fewer`} disabled={value <= 0} onClick={() => onChange(value - 1)}>−</button>
        <input aria-label={label} inputMode="numeric" className="h-11 w-14 rounded-xl border-2 border-ink bg-white text-center font-display text-2xl" value={value}
          onChange={(e) => { const n = toCount(e.target.value); if (n === null) onChange(0); else if (!Number.isNaN(n)) onChange(Math.min(n, max)) }} />
        <button type="button" className={btn} aria-label={`${label}: one more`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  )
}

export const levelStyle: Record<Level, { fill: string; chip: string; word: string }> = {
  safe: { fill: 'bg-green', chip: 'bg-green text-ink', word: 'Safe' },
  close: { fill: 'bg-yellow', chip: 'bg-yellow text-ink', word: 'Cutting it close' },
  below: { fill: 'bg-red', chip: 'bg-red text-ink', word: 'Below' },
  nodata: { fill: 'bg-ink/20', chip: 'bg-white text-ink', word: 'No classes yet' },
}
export const Chip = ({ level, children }: { level: Level; children?: ReactNode }) => (
  <span className={`inline-block rounded-full border-2 border-ink px-3 py-0.5 text-sm font-bold ${levelStyle[level].chip}`}>{children ?? levelStyle[level].word}</span>
)

/** Progress bar with a flag planted at the target. */
export function Meter({ count, target, level, tall }: { count: Count; target: number; level: Level; tall?: boolean }) {
  const p = percentage(count) ?? 0
  return (
    <div className="relative pt-5" role="img" aria-label={`${p.toFixed(1)} percent, target ${target} percent`}>
      <span className="absolute top-0 -translate-x-1/2 text-xs font-bold" style={{ left: `${target}%` }}>{target}%</span>
      <div className={`overflow-hidden rounded-full border-[2.5px] border-ink bg-white ${tall ? 'h-8' : 'h-4'}`}>
        <div className={`stripes h-full transition-[width] duration-300 ${levelStyle[level].fill}`} style={{ width: `${p}%` }} />
      </div>
      <span className={`absolute bottom-[-3px] w-[3px] bg-ink ${tall ? 'h-10' : 'h-6'}`} style={{ left: `${target}%` }} />
    </div>
  )
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : word.endsWith('s') ? 'es' : 's'}`
