/** Reads a report entirely in the browser. Text layer first; OCR only for scans. */
import { parseReport, type ParsedReport, type Word } from './reportParser'
import { textWords } from './words'

export type Progress = (message: string) => void
export interface ReadResult extends ParsedReport { usedOcr: boolean; reportDate: string }

export async function readReport(file: File, onProgress: Progress): Promise<ReadResult> {
  if (file.size > 10 * 1024 * 1024) throw new Error('That file is over 10 MB. eSPro reports are much smaller.')
  onProgress('Opening your report…')
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&inline'),
  ])
  pdfjs.GlobalWorkerOptions.workerPort ??= new worker.default()
  let doc
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  } catch (e) {
    throw new Error((e as Error).name === 'PasswordException' ? 'This PDF is password-protected. Download it again without a password.' : 'This file could not be opened as a PDF.')
  }
  // Knowledge Pro stamps the download time into the PDF, e.g. "D:20261229184041+05'30'".
  const info = (await doc.getMetadata().catch(() => null))?.info as { CreationDate?: string } | undefined
  const d = info?.CreationDate?.match(/^D:(\d{4})(\d\d)(\d\d)/)
  const reportDate = d ? new Date(+d[1], +d[2] - 1, +d[3]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  const pageCount = Math.min(doc.numPages, 6)
  const pages: Word[][] = []
  for (let i = 1; i <= pageCount; i++) pages.push(await textWords(await doc.getPage(i)))
  const fromText = parseReport(pages)
  if (fromText.courses.length) return { ...fromText, usedOcr: false, reportDate }

  onProgress('No readable text, so scanning the pages. This can take a minute…')
  const canvases: HTMLCanvasElement[] = []
  for (let i = 1; i <= pageCount; i++) {
    const page = await doc.getPage(i)
    const viewport = page.getViewport({ scale: 3 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, viewport }).promise
    removeRules(canvas)
    canvases.push(canvas)
  }
  const { ocrWords } = await import('./ocr')
  const result = parseReport(await ocrWords(canvases, onProgress))
  result.warnings.unshift('This was read by scanning an image, which can misread digits. Compare every number with your report.')
  return { ...result, usedOcr: true, reportDate }
}

/** Table borders confuse OCR, so paint out long straight dark runs. */
function removeRules(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const { width: W, height: H } = canvas
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data
  const dark = new Uint8Array(W * H)
  for (let p = 0; p < W * H; p++) dark[p] = d[p * 4] * 0.3 + d[p * 4 + 1] * 0.6 + d[p * 4 + 2] * 0.1 < 170 ? 1 : 0
  const wipe = new Uint8Array(W * H)
  const scan = (outer: number, inner: number, at: (o: number, i: number) => number) => {
    for (let o = 0; o < outer; o++) {
      let start = 0
      for (let i = 0; i <= inner; i++) {
        if (i < inner && dark[at(o, i)]) continue
        if (i - start > 70) for (let k = start; k < i; k++) wipe[at(o, k)] = 1
        start = i + 1
      }
    }
  }
  scan(H, W, (y, x) => y * W + x)
  scan(W, H, (x, y) => y * W + x)
  for (let p = 0; p < W * H; p++) if (wipe[p]) d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = 255
  ctx.putImageData(img, 0, 0)
}
