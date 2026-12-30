/**
 * Parser for CHRIST Knowledge Pro "Attendance for class" reports.
 * Works on positioned words, so the text layer and OCR share one code path.
 * It reads only the attendance table: name and register number are never extracted.
 */
export interface Word { text: string; x: number; y: number; w: number; h: number }
export interface ParsedCourse { name: string; code: string; type: string; conducted: number | null; attended: number | null; flags: string[] }
export interface ParsedReport {
  courses: ParsedCourse[]
  overall: { conducted: number | null; attended: number | null; percentage: number | null }
  warnings: string[]
}

type Col = 'conducted' | 'present' | 'absent' | 'pct'
interface Columns { serialEnd: number; type: number | null; num: Partial<Record<Col, number>> }
interface Line { y: number; h: number; words: Word[]; text: string }

const centre = (w: Word) => w.x + w.w / 2
const NUM = /^\d+(\.\d+)?%?$/

function toLines(words: Word[]): Line[] {
  const sorted = words
    .map((w) => ({ ...w, text: w.text.replace(/[|\[\]{}]/g, ' ').trim() }))
    .filter((w) => w.text && !/^[_\-—.,:;'"]{2,}$/.test(w.text))
    .sort((a, b) => a.y - b.y)
  const lines: Line[] = []
  for (const w of sorted) {
    const last = lines[lines.length - 1]
    if (last && Math.abs(w.y - last.y) < Math.max(last.h, w.h) * 0.6) last.words.push(w)
    else lines.push({ y: w.y, h: w.h, words: [w], text: '' })
  }
  for (const l of lines) {
    l.words.sort((a, b) => a.x - b.x)
    l.text = l.words.map((w) => w.text).join(' ')
  }
  return lines
}

function findHeader(line: Line): Columns | null {
  const find = (re: RegExp) => line.words.find((w) => re.test(w.text))
  const conducted = find(/conducted|held/i)
  const present = find(/present|attended/i)
  if (!conducted || !present) return null
  const num: Columns['num'] = { conducted: centre(conducted), present: centre(present) }
  const absent = find(/absent/i)
  const pct = find(/percent|^%$/i)
  if (absent) num.absent = centre(absent)
  if (pct) num.pct = centre(pct)
  const subject = find(/subject|course/i)
  const type = find(/attendance|^type/i)
  return { serialEnd: subject ? subject.x - line.h * 0.5 : 0, type: type ? type.x - line.h * 0.8 : null, num }
}

const TYPE_RE = /\b(theory|practical|extra[\s-]*curricular|tutorial|project|lab)$/i
const CODE_RE = /^([A-Z]{2,6}[- ]?\d{2,4}[A-Z]{0,3})\b[\s:-]*/

export function titleCase(s: string): string {
  const small = new Set(['and', 'of', 'to', 'the', 'in', 'for', 'on', 'with', 'a', 'an'])
  return s
    .split(/\s+/)
    .map((w, i) => {
      if (/^[Il1]{2,3}$/.test(w)) return 'I'.repeat(w.length) // OCR reads roman II / III as l or 1
      if (/^(I{1,3}|IV|V|VI{0,3}|IX|X|AI|ML|IT|HR|IOT)$/i.test(w)) return w.toUpperCase()
      const l = w.toLowerCase()
      if (i && small.has(l)) return l
      return l.replace(/(^|[-(/])([a-z])/g, (_, p, ch) => p + ch.toUpperCase())
    })
    .join(' ')
}

/** A data row: at least two numeric cells under the number columns. */
function readRow(line: Line, cols: Columns) {
  const entries = Object.entries(cols.num) as [Col, number][]
  const spacing = Math.abs(cols.num.present! - cols.num.conducted!)
  const numStart = Math.min(...entries.map(([, x]) => x)) - spacing * 0.6
  const values: Partial<Record<Col, number>> = {}
  for (const w of line.words) {
    if (centre(w) < numStart || !NUM.test(w.text)) continue
    const [col, x] = entries.reduce((a, b) => (Math.abs(b[1] - centre(w)) < Math.abs(a[1] - centre(w)) ? b : a))
    if (Math.abs(x - centre(w)) < spacing * 0.75) values[col] = parseFloat(w.text)
  }
  return { values, left: line.words.filter((w) => centre(w) < numStart) }
}

/** Without a readable header, assume the standard Knowledge Pro order. */
function readRowByShape(line: Line) {
  const m = line.text.match(/^(.*?[A-Za-z].*?)\s+(\d{1,4})\s+(\d{1,4})\s+(\d{1,4})\s+(\d{1,3}\.\d+)%?$/)
  if (!m) return null
  return { name: m[1], values: { conducted: +m[2], present: +m[3], absent: +m[4], pct: +m[5] } as Partial<Record<Col, number>> }
}

function checkRow(v: Partial<Record<Col, number>>) {
  let { conducted, present } = v
  const { absent, pct } = v
  const flags: string[] = []
  if (conducted === undefined && present !== undefined && absent !== undefined) {
    conducted = present + absent
    flags.push('Conducted was unreadable, so it was worked out from present + absent.')
  }
  if (present === undefined && conducted !== undefined && absent !== undefined && absent <= conducted) {
    present = conducted - absent
    flags.push('Present was unreadable, so it was worked out from conducted − absent.')
  }
  if (conducted === undefined || present === undefined) flags.push('A number is missing. Fill it in from your report.')
  else {
    if (present > conducted) flags.push('Attended is more than conducted.')
    if (absent !== undefined && present + absent !== conducted) flags.push('Present + absent does not equal conducted.')
    if (pct !== undefined && conducted > 0 && Math.abs((present / conducted) * 100 - pct) > 0.051)
      flags.push(`The report prints ${pct}%, which does not match these counts.`)
  }
  return { conducted: conducted ?? null, attended: present ?? null, flags }
}

export function parseReport(pages: Word[][]): ParsedReport {
  const courses: ParsedCourse[] = []
  const overall: ParsedReport['overall'] = { conducted: null, attended: null, percentage: null }
  const warnings: string[] = []
  const rawNames: string[] = []
  let cols: Columns | null = null
  let done = false

  for (const words of pages) {
    let lastNameY: number | null = null
    let firstOnPage = true
    for (const line of toLines(words)) {
      const header = findHeader(line)
      if (header) { cols = header; continue }

      const pctLine = line.text.match(/(total|overall|aggregate)\s*(attendance)?\s*percentage\D{0,4}(\d{1,3}(\.\d+)?)/i)
      if (pctLine && !line.text.includes('=')) { overall.percentage = parseFloat(pctLine[3]); done = true; continue }
      if (/^\W*(grand\s+)?total\b/i.test(line.text) && !line.text.includes('=')) {
        const n = line.words.filter((w) => NUM.test(w.text)).map((w) => parseFloat(w.text))
        if (cols) {
          const { values } = readRow(line, cols)
          overall.conducted = values.conducted ?? null
          overall.attended = values.present ?? null
        } else if (n.length >= 2) [overall.conducted, overall.attended] = n
        done = true
        continue
      }
      if (done || /^\s*\*/.test(line.text)) continue

      let values: Partial<Record<Col, number>> = {}
      let nameText = ''
      let type = ''
      if (cols) {
        const row = readRow(line, cols)
        const serial = row.left.filter((w) => centre(w) < cols!.serialEnd && /^\d{1,3}\.?$/.test(w.text))
        const rest = row.left.filter((w) => !serial.includes(w))
        const typeX = cols.type
        nameText = rest.filter((w) => typeX === null || w.x < typeX).map((w) => w.text).join(' ')
        type = typeX === null ? '' : rest.filter((w) => w.x >= typeX).map((w) => w.text).join(' ')
        values = row.values
        // a listed course whose numbers could not be read is kept and flagged, not dropped
        const unreadable = serial.length > 0 && !!nameText && TYPE_RE.test(type)
        const isRow = (Object.keys(values).length >= 2 && (nameText || serial.length)) || unreadable
        if (!isRow) {
          // wrapped subject name: the next line down, in the name column only
          const prev = courses[courses.length - 1]
          const near = lastNameY === null ? firstOnPage && !!prev : line.y - lastNameY < line.h * 2.2
          if (prev && near && nameText && !type && Object.keys(values).length === 0 && !/register|name\s*:|attendance for/i.test(line.text)) {
            rawNames[rawNames.length - 1] += ' ' + nameText
            lastNameY = line.y
          }
          continue
        }
      } else {
        const row = readRowByShape(line)
        if (!row) continue
        nameText = row.name.replace(/^\d{1,3}[.\s]+/, '')
        const t = nameText.match(TYPE_RE)
        if (t) { type = t[0]; nameText = nameText.slice(0, -t[0].length).trim() }
        values = row.values
      }
      const checked = checkRow(values)
      rawNames.push(nameText)
      courses.push({ name: '', code: '', type: titleCase(type), ...checked })
      lastNameY = line.y
      firstOnPage = false
    }
  }

  courses.forEach((c, i) => {
    let raw = rawNames[i].trim()
    const code = raw.match(CODE_RE)
    if (code) { c.code = code[1]; raw = raw.slice(code[0].length) }
    c.name = titleCase(raw)
    if (!c.name) c.flags.push('Course name was unreadable.')
  })

  const seen = new Set<string>()
  for (const c of courses) {
    const key = `${c.name}|${c.type}`.toLowerCase()
    if (seen.has(key)) c.flags.push('This course appears twice.')
    seen.add(key)
  }

  if (!courses.length) warnings.push('No course rows were found.')
  else if (!cols) warnings.push('The table headings could not be read, so the usual column order was assumed. Check every row.')
  if (overall.conducted === null || overall.attended === null) warnings.push('No overall total was found. Check the overall figures.')
  else {
    const c = courses.reduce((t, x) => t + (x.conducted ?? 0), 0)
    const a = courses.reduce((t, x) => t + (x.attended ?? 0), 0)
    if (c !== overall.conducted || a !== overall.attended)
      warnings.push(`The course rows add up to ${a}/${c}, but the report total reads ${overall.attended}/${overall.conducted}. A row may be missing or misread.`)
    if (overall.percentage !== null && overall.conducted > 0 && Math.abs((overall.attended / overall.conducted) * 100 - overall.percentage) > 0.051)
      warnings.push(`The report's ${overall.percentage}% does not match its own total counts.`)
  }
  return { courses, overall, warnings }
}
