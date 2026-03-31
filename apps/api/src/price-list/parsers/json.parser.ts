import { readFile } from 'fs/promises'
import type { IFileParser, RawRow } from './parser.interface'

export class JsonParser implements IFileParser {
  async parse(filePath: string): Promise<RawRow[]> {
    const content = await readFile(filePath, 'utf-8')
    const data: unknown = JSON.parse(content)

    // Accept both array-at-root and { data: [...] } / { items: [...] } shapes
    if (Array.isArray(data)) return data as RawRow[]
    if (data && typeof data === 'object') {
      for (const key of ['data', 'items', 'products', 'prices', 'rows']) {
        const candidate = (data as Record<string, unknown>)[key]
        if (Array.isArray(candidate)) return candidate as RawRow[]
      }
    }

    throw new Error('JSON file must contain an array or an object with a known array key')
  }
}
