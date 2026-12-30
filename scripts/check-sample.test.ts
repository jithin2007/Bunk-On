// Run against a real report without committing it: REPORT=/path/to.pdf npx vitest run scripts/check-sample.test.ts
import { readFileSync } from 'node:fs'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { it } from 'vitest'
import { parseReport } from '../src/lib/reportParser'
import { textWords } from '../src/lib/words'
it.skipIf(!process.env.REPORT)('prints what the parser reads', async () => {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(process.env.REPORT!)) }).promise
  const pages = []
  for (let i = 1; i <= doc.numPages; i++) pages.push(await textWords(await doc.getPage(i)))
  const r = parseReport(pages)
  for (const c of r.courses) console.log(c.name, '|', c.type, '|', `${c.attended}/${c.conducted}`, c.flags.join(' '))
  console.log(r.overall, r.warnings)
})
