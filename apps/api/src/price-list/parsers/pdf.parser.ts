import { readFile } from 'fs/promises'
import * as pdfParseLib from 'pdf-parse'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pdfParse: (buf: Buffer) => Promise<{ text: string }> = (pdfParseLib as any).default ?? pdfParseLib
import type { IFileParser, RawRow } from './parser.interface'

export class PdfParser implements IFileParser {
  async parse(filePath: string): Promise<RawRow[]> {
    const buffer = await readFile(filePath)
    const { text } = await pdfParse(buffer)

    // Heuristic: split into lines, detect tabular rows via whitespace alignment
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length === 0) return []

    // Try to detect a header row (first line with multiple words separated by 2+ spaces)
    const headerLine = lines[0]!
    const headers = headerLine.split(/\s{2,}/).map((h) => h.trim().toLowerCase())

    if (headers.length < 2) {
      // No structured table found — return raw text rows for downstream processing
      return lines.map((line, i) => ({ _line: i, _text: line }))
    }

    return lines.slice(1).map((line) => {
      const cells = line.split(/\s{2,}/)
      return Object.fromEntries(
        headers.map((h, i) => [h, cells[i]?.trim() ?? null]),
      ) as RawRow
    })
  }
}
