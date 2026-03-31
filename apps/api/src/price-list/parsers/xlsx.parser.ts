import { readFile, utils } from 'xlsx'
import type { IFileParser, RawRow } from './parser.interface'

export class XlsxParser implements IFileParser {
  async parse(filePath: string): Promise<RawRow[]> {
    const workbook = readFile(filePath)
    const sheet = workbook.Sheets[workbook.SheetNames[0]!]
    if (!sheet) return []
    return utils.sheet_to_json<RawRow>(sheet, { defval: null })
  }
}
