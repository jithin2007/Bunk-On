// Copies the OCR engine and English data into public/ocr.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
mkdirSync('public/ocr', { recursive: true })
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
copyFileSync('node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'public/ocr/tesseract-core-simd-lstm.wasm.js')
const data = readFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz').toString('base64')
writeFileSync('public/ocr/eng.json', JSON.stringify({ data }))
