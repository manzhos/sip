export interface RawRow {
  [key: string]: string | number | boolean | null | undefined
}

export interface IFileParser {
  parse(filePath: string): Promise<RawRow[]>
}
