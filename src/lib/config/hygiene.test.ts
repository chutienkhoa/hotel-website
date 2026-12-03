import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONFIG_VARIABLES, parseServerConfig } from './schema'

const root = process.cwd()

function listFiles(dir: string, accept: (path: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return listFiles(full, accept)
    return accept(full) ? [full] : []
  })
}

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

// Ghép chuỗi để chính tệp test này không khớp khi quét.
const PUBLIC_VARIABLE = new RegExp('NEXT_' + 'PUBLIC_[A-Z0-9_]+')

describe('vệ sinh cấu hình và bí mật', () => {
  it('không có biến NEXT_PUBLIC_* trong mã, cấu hình hay tệp .env mẫu (AC-3)', () => {
    const files = [
      ...listFiles(join(root, 'src'), () => true),
      ...[
        '.env.example',
        'next.config.ts',
        'package.json',
        'postcss.config.mjs',
        'eslint.config.mjs',
      ].map((f) => join(root, f)),
    ].filter((f) => !f.endsWith('hygiene.test.ts'))
    const offenders = files.filter((file) => PUBLIC_VARIABLE.test(readFileSync(file, 'utf8')))
    expect(offenders.map((f) => relative(root, f))).toEqual([])
  })

  it('jsqr chỉ là phụ thuộc của test: không file chạy thật nào import (PMS-WEB-03 D5-1)', () => {
    const production = listFiles(join(root, 'src'), (file) => /\.(ts|tsx)$/.test(file)).filter(
      (file) => !/\.test\.tsx?$/.test(file) && !file.includes(`${join('src', 'test')}/`),
    )
    const importing = production.filter((file) =>
      /from ['"]jsqr['"]/.test(readFileSync(file, 'utf8')),
    )
    expect(importing.map((f) => relative(root, f))).toEqual([])
    const manifest = JSON.parse(read('package.json')) as {
      dependencies: Record<string, string>
      devDependencies: Record<string, string>
    }
    expect(manifest.dependencies.jsqr).toBeUndefined()
    expect(manifest.devDependencies.jsqr).toBe('1.4.0')
  })

  it('.gitignore loại tệp môi trường thật, phụ thuộc, bản build và báo cáo test (AC-11)', () => {
    const lines = read('.gitignore')
      .split('\n')
      .map((l) => l.trim())
    for (const entry of [
      '.env',
      '.env.*',
      '!.env.example',
      'node_modules/',
      '.next/',
      'playwright-report/',
      'test-results/',
    ]) {
      expect(lines, entry).toContain(entry)
    }
  })

  it('.env.example liệt kê đúng tập biến mà schema đọc, không thừa không thiếu', () => {
    const names = read('.env.example')
      .split('\n')
      .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
      .map((line) => line.split('=')[0])
    expect([...names].sort()).toEqual([...CONFIG_VARIABLES].sort())
  })

  it('.env.example không chứa bí mật dùng được: sao chép nguyên văn thì cấu hình bị từ chối', () => {
    const values = Object.fromEntries(
      read('.env.example')
        .split('\n')
        .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
        .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
    )
    const result = parseServerConfig(values)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect([...new Set(result.issues.map((i) => i.variable))]).toEqual(['PMS_PUBLIC_SERVICE_KEY'])
    }
  })
})
