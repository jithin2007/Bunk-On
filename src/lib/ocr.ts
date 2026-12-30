/** Tesseract, served from our own files so no report or request leaves for a third party. */
import { createWorker, PSM } from 'tesseract.js'
import type { Word } from './reportParser'

const asset = (name: string) => new URL(`ocr/${name}`, document.baseURI).href

/**
 * The language data ships as base64 JSON (hosts that reject .gz files still serve it).
 * A tiny wrapper around the worker answers Tesseract's request for it, so nothing goes to a CDN.
 */
function workerScript(): string {
  const source = `
const realFetch = self.fetch.bind(self)
self.fetch = async (url, options) => {
  if (!String(url).includes('eng.traineddata')) return realFetch(url, options)
  const res = await realFetch(${JSON.stringify(asset('eng.json'))})
  if (!res.ok) return res
  const { data } = await res.json()
  return new Response(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)))
}
importScripts(${JSON.stringify(asset('worker.min.js'))})`
  return URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
}

/** Tesseract can hang rather than reject when it fails to load, so every step has a limit. */
const within = <T>(ms: number, p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The scanner took too long. Type your numbers in instead.')), ms))])

export async function ocrWords(canvases: HTMLCanvasElement[], onProgress: (m: string) => void): Promise<Word[][]> {
  const script = workerScript()
  const worker = await within(60_000, createWorker('eng', 1, {
    workerPath: script,
    workerBlobURL: false,
    langPath: 'https://bundled.invalid',
    corePath: asset('tesseract-core-simd-lstm.wasm.js'),
    cacheMethod: 'none',
    errorHandler: () => {},
  }))
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
    const pages: Word[][] = []
    for (const [i, canvas] of canvases.entries()) {
      onProgress(`Scanning page ${i + 1} of ${canvases.length}…`)
      const { data } = await within(90_000, worker.recognize(canvas, {}, { blocks: true }))
      const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
      pages.push(words.map((w) => ({ text: w.text, x: w.bbox.x0 / 3, y: (w.bbox.y0 + w.bbox.y1) / 6, w: (w.bbox.x1 - w.bbox.x0) / 3, h: 8 })))
    }
    return pages
  } finally {
    await worker.terminate()
    URL.revokeObjectURL(script)
  }
}
