import { readFile } from 'fs/promises'
import { XMLParser } from 'fast-xml-parser'
import type { IFileParser, RawRow } from './parser.interface'

export class XmlParser implements IFileParser {
  private readonly xmlParser = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true })

  async parse(filePath: string): Promise<RawRow[]> {
    const content = await readFile(filePath, 'utf-8')
    const parsed: unknown = this.xmlParser.parse(content)

    // Walk the parsed tree to find the first array of objects
    return this.findFirstArray(parsed as Record<string, unknown>)
  }

  private findFirstArray(node: unknown, depth = 0): RawRow[] {
    if (depth > 5 || !node || typeof node !== 'object') return []

    for (const value of Object.values(node as Record<string, unknown>)) {
      if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
        return value as RawRow[]
      }
      const nested = this.findFirstArray(value, depth + 1)
      if (nested.length > 0) return nested
    }

    return []
  }
}
