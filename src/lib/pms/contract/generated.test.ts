// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ESLint } from 'eslint'
import { afterAll, describe, expect, it } from 'vitest'
import { CONTRACT_DIR } from '../../../../e2e/support/pms-contract'

// TP-F2-20 (drift của kiểu sinh ra) và TP-F2-22 (lint cấm ép kiểu trong lib/pms).

const script = join(process.cwd(), 'scripts', 'pms-contract-types.mjs')
const generated = join(process.cwd(), 'src', 'lib', 'pms', 'contract', 'generated')
const temporary: string[] = []

function copyOf(source: string): string {
  const target = mkdtempSync(join(tmpdir(), 'pms-types-'))
  temporary.push(target)
  cpSync(source, target, { recursive: true })
  return target
}

function check(...args: string[]) {
  return spawnSync(process.execPath, [script, '--check', ...args], { encoding: 'utf8' })
}

afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true })
})

describe('kiểu sinh từ schema', { timeout: 60_000 }, () => {
  it('TP-F2-20: tệp đã commit khớp bản sinh lại từ schema canonical', () => {
    const result = check()
    expect(result.stderr).toBe('')
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('29 schema')
  })

  it('TP-F2-20: đổi một schema làm kiểm tra thất bại và nêu tệp lệch', () => {
    const schemas = copyOf(join(CONTRACT_DIR, 'schemas'))
    const file = join(schemas, 'manage-cancel-response.schema.json')
    writeFileSync(file, readFileSync(file, 'utf8').replace('"CANCELLED"', '"VOIDED"'))
    const result = check('--schemas', schemas)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('lệch manage-cancel-response.ts')
  })

  it('TP-F2-20: sửa tay hoặc thừa tệp sinh ra cũng làm kiểm tra thất bại', () => {
    const out = copyOf(generated)
    writeFileSync(join(out, 'site-config.ts'), 'export type SiteConfig = never\n')
    writeFileSync(join(out, 'leftover.ts'), '')
    rmSync(join(out, 'quote-request.ts'))
    const result = check('--out', out)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('lệch site-config.ts')
    expect(result.stderr).toContain('thừa leftover.ts')
    expect(result.stderr).toContain('thiếu quote-request.ts')
  })
})

describe('lint của lib/pms', { timeout: 60_000 }, () => {
  async function rulesFor(code: string, filePath: string) {
    const [result] = await new ESLint().lintText(code, { filePath })
    return result?.messages.map((message) => message.ruleId) ?? []
  }

  it('TP-F2-22: cấm as, !, any và fetch ngoài transport/send.ts', async () => {
    const code = [
      "export const a = JSON.parse('1') as number",
      'export const b = [1].at(0)!',
      'export const c: any = 1',
      "export const d = () => fetch('http://x.invalid')",
    ].join('\n')
    expect(await rulesFor(code, 'src/lib/pms/probe.ts')).toEqual(
      expect.arrayContaining([
        '@typescript-eslint/consistent-type-assertions',
        '@typescript-eslint/no-non-null-assertion',
        '@typescript-eslint/no-explicit-any',
        'no-restricted-globals',
      ]),
    )
  })

  it('AC-F2-01: mã ngoài lib/pms không dùng được cấu hình PMS', async () => {
    const code = 'export const read = (config: { pmsOrigin: string }) => config.pmsOrigin'
    expect(await rulesFor(code, 'src/features/probe.ts')).toContain('no-restricted-syntax')
  })

  it('ranh giới: component và template không import @/lib/pms', async () => {
    const code = "import { getSiteConfig } from '@/lib/pms'\nexport const x = getSiteConfig"
    for (const file of ['src/components/probe.tsx', 'src/templates/probe.tsx']) {
      expect(await rulesFor(code, file), file).toContain('no-restricted-imports')
    }
  })
})
