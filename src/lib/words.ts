import type { Word } from './reportParser'
type PageLike = { getViewport(o: { scale: number }): { height: number }; getTextContent(): Promise<{ items: any[] }> }
/** Text-layer items as top-down positioned words (one per table cell line). */
export async function textWords(page: PageLike): Promise<Word[]> {
  const { height } = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  return content.items
    .filter((i) => i.str?.trim())
    .map((i) => ({ text: i.str.trim(), x: i.transform[4], y: height - i.transform[5], w: i.width, h: i.height || 8 }))
}
