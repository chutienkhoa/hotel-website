import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveTemplate } from './registry'

// `next/font` chỉ chạy được qua bộ biên dịch của Next.js; build thật kiểm phông (E2E).
vi.mock('next/font/local', () => ({ default: () => ({ style: { fontFamily: 'stub' } }) }))

describe('registry template (AC-F3-06)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mã đã biết trả đúng module và không cảnh báo', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveTemplate('modern-tropical').code).toBe('modern-tropical')
    expect(resolveTemplate(undefined).code).toBe('modern-tropical')
    expect(warn).not.toHaveBeenCalled()
  })

  it('mã lạ ⇒ Modern Tropical và một cảnh báo', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveTemplate('coastal').code).toBe('modern-tropical')
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      JSON.stringify({ event: 'template.fallback', requested: 'coastal' }),
    )
  })

  it('khóa kế thừa của object không được coi là template', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const code of ['__proto__', 'constructor', 'toString']) {
      expect(resolveTemplate(code).code, code).toBe('modern-tropical')
    }
  })

  it('mã trong log được lọc ký tự điều khiển và cắt độ dài', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    resolveTemplate(`x\n{"event":"forged"}${'a'.repeat(200)}`)
    const line = String(warn.mock.calls[0]?.[0])
    expect(line).not.toContain('\n')
    const logged: { requested: string } = JSON.parse(line)
    expect(logged.requested).toHaveLength(64)
    expect(logged.requested).toMatch(/^[A-Za-z0-9._?-]+$/)
  })
})
