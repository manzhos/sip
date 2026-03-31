import type { IFileParser } from './parser.interface'
import { CsvParser } from './csv.parser'
import { XlsxParser } from './xlsx.parser'
import { JsonParser } from './json.parser'
import { XmlParser } from './xml.parser'
import { PdfParser } from './pdf.parser'

const MIME_MAP: Record<string, () => IFileParser> = {
  'text/csv': () => new CsvParser(),
  'text/plain': () => new CsvParser(), // often .txt price lists are CSV-like

  'application/vnd.ms-excel': () => new XlsxParser(),
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': () => new XlsxParser(),

  'application/json': () => new JsonParser(),

  'application/xml': () => new XmlParser(),
  'text/xml': () => new XmlParser(),

  'application/pdf': () => new PdfParser(),
}

const EXT_MAP: Record<string, () => IFileParser> = {
  csv: () => new CsvParser(),
  txt: () => new CsvParser(),
  xls: () => new XlsxParser(),
  xlsx: () => new XlsxParser(),
  json: () => new JsonParser(),
  xml: () => new XmlParser(),
  pdf: () => new PdfParser(),
}

export function createParser(mimeType: string, originalName: string): IFileParser {
  if (MIME_MAP[mimeType]) return MIME_MAP[mimeType]!()

  const ext = originalName.split('.').pop()?.toLowerCase() ?? ''
  if (EXT_MAP[ext]) return EXT_MAP[ext]!()

  throw new Error(`Unsupported file type: ${mimeType} (${originalName})`)
}
