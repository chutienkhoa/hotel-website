import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'
import { expect, test } from '@playwright/test'
import { SECRET_SENTINEL, VALID_CONFIG_ENV } from './support/env'

// Máy chủ E2E được build và chạy với PMS_PUBLIC_SERVICE_KEY = SECRET_SENTINEL và một bí mật đặt phòng tổng hợp
// (playwright.config.ts).
const nextDir = join(process.cwd(), '.next')

/**
 * `next dev` đang chạy trên máy phát triển ghi và xóa tệp trong `.next/dev` giữa lúc liệt kê và lúc đọc.
 * Chỉ bỏ qua đúng tệp đã biến mất ở đó; mọi lỗi khác vẫn làm test thất bại.
 */
function unlessVanished<T>(path: string, read: () => T, gone: T): T {
  try {
    return read()
  } catch (error) {
    const vanished = error instanceof Error && 'code' in error && error.code === 'ENOENT'
    if (vanished && path.startsWith(join(nextDir, 'dev') + sep)) return gone
    throw error
  }
}

function walk(dir: string, skip: (path: string) => boolean): string[] {
  const names = unlessVanished(dir, () => readdirSync(dir), [])
  return names.flatMap((name) => {
    const full = join(dir, name)
    if (skip(full)) return []
    const isDirectory = unlessVanished(full, () => statSync(full).isDirectory(), undefined)
    if (isDirectory === undefined) return []
    return isDirectory ? walk(full, skip) : [full]
  })
}

const contains = (file: string, needle: string) =>
  unlessVanished(file, () => readFileSync(file).includes(needle), false)

const SECRETS = [
  SECRET_SENTINEL,
  VALID_CONFIG_ENV.BOOKING_ATTEMPT_SECRET,
  VALID_CONFIG_ENV.TURNSTILE_SECRET_KEY,
]

function filesContaining(files: string[]): string[] {
  return files.filter((file) => SECRETS.some((secret) => contains(file, secret)))
}

test.describe('rò bí mật trong bản build', () => {
  test('.next/static (tài nguyên gửi tới trình duyệt) không chứa khóa bí mật mẫu', () => {
    const files = walk(join(nextDir, 'static'), () => false)
    expect(files.length).toBeGreaterThan(0)
    // Đối chứng dương: bộ quét thật sự đọc được CSS đã biên dịch (có lớp header của template).
    expect(files.some((file) => readFileSync(file, 'utf8').includes('.mt-header'))).toBe(true)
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
    expect(files.some((file) => contains(file, 'Cấu hình không hợp lệ'))).toBe(true)
    expect(filesContaining(files)).toEqual([])
  })
})
