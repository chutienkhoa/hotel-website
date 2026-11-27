import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { SECRET_SENTINEL } from './support/env'

// Máy chủ E2E được build và chạy với PMS_PUBLIC_SERVICE_KEY = SECRET_SENTINEL (playwright.config.ts).
const nextDir = join(process.cwd(), '.next')

function walk(dir: string, skip: (path: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (skip(full)) return []
    return statSync(full).isDirectory() ? walk(full, skip) : [full]
  })
}

function filesContaining(files: string[]): string[] {
  return files.filter((file) => readFileSync(file).includes(SECRET_SENTINEL))
}

test.describe('rò bí mật trong bản build', () => {
  test('.next/static (tài nguyên gửi tới trình duyệt) không chứa khóa bí mật mẫu', () => {
    const files = walk(join(nextDir, 'static'), () => false)
    expect(files.length).toBeGreaterThan(0)
    // Đối chứng dương: bộ quét thật sự đọc được CSS đã biên dịch (có lớp tiện ích Tailwind của trang nền tảng).
    expect(files.some((file) => readFileSync(file, 'utf8').includes('.text-2xl'))).toBe(true)
    expect(filesContaining(files)).toEqual([])
  })

  test('HTML dựng sẵn và tài nguyên RSC không chứa khóa bí mật mẫu', () => {
    const files = walk(join(nextDir, 'server'), () => false).filter((f) =>
      /\.(html|rsc|segment\.rsc|meta)$/.test(f),
    )
    expect(filesContaining(files)).toEqual([])
  })

  test('toàn bộ .next/server (trừ cache) không chứa khóa bí mật mẫu', () => {
    const files = walk(
      nextDir,
      (path) => path.includes(`${join('.next', 'cache')}`) || path.endsWith('.next/cache'),
    )
    expect(files.length).toBeGreaterThan(0)
    // Đối chứng dương: bộ quét đọc được mã server đã biên dịch (có thông điệp lỗi cấu hình của chúng ta).
    expect(files.some((file) => readFileSync(file, 'utf8').includes('Cấu hình không hợp lệ'))).toBe(
      true,
    )
    expect(filesContaining(files)).toEqual([])
  })
})
