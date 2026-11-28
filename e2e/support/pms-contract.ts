// Đọc hợp đồng canonical cho test (fixture, manifest, negative control, corpus). Chỉ đọc, không chép.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const CONTRACT_DIR = join(process.cwd(), 'docs/development/contracts/public-api-v1')

export type ManifestRow = {
  fixture: string
  schema: string
  httpStatus: number
  scenario?: string
  responseHeaders?: Record<string, string>
}

export type NegativeControl = { id: string; schema: string; reason: string; payload: unknown }

export type CorpusEntry = { id: string; code: string; publicSchema: { valid: boolean } }

function read(path: string) {
  return JSON.parse(readFileSync(join(CONTRACT_DIR, path), 'utf8'))
}

export function manifest(): ManifestRow[] {
  return read('fixtures/manifest.json')
}

export function negativeControls(): NegativeControl[] {
  return read('negative/negative-controls.json')
}

export function roomTypeCodeCorpus(): CorpusEntry[] {
  return read('corpus/room-type-code.json').entries
}

/** Nội dung một fixture, ví dụ `fixture('quote.ok')`. Mỗi lần gọi là một bản mới. */
export function fixture(name: string) {
  return read(`fixtures/${name}.json`)
}

export function fixtureText(name: string): string {
  return readFileSync(join(CONTRACT_DIR, 'fixtures', `${name}.json`), 'utf8')
}

export function schemaDocument(name: string) {
  return read(`schemas/${name}.schema.json`)
}

export function schemaFileNames(): string[] {
  return readdirSync(join(CONTRACT_DIR, 'schemas'))
    .filter((file) => file.endsWith('.schema.json'))
    .map((file) => file.replace(/\.schema\.json$/, ''))
    .sort()
}
