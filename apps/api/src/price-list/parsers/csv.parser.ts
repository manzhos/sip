import { createReadStream } from 'fs'
import { parse } from 'csv-parse'
import type { IFileParser, RawRow } from './parser.interface'

export class CsvParser implements IFileParser {
  async parse(filePath: string): Promise<RawRow[]> {
    return new Promise((resolve, reject) => {
      const rows: RawRow[] = []

      createReadStream(filePath)
        .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
        .on('data', (row: RawRow) => rows.push(row))
        .on('end', () => resolve(rows))
        .on('error', reject)
    })
  }
}
