import { describe, expect, it } from 'vitest'
import en from '../../messages/en.json'
import vi from '../../messages/vi.json'
import { isAppLocale, loadMessages, mergeMessages, resolveLocale } from './messages'

function flatten(tree: Record<string, unknown>, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') acc[path] = value
    else if (typeof value === 'object' && value !== null)
      Object.assign(acc, flatten(value as Record<string, unknown>, path))
    return acc
  }, {})
}

describe('tài nguyên bản dịch', () => {
  const viKeys = flatten(vi)
  const enKeys = flatten(en)

  it('vi và en có đúng cùng một tập khóa', () => {
    expect(Object.keys(enKeys).sort()).toEqual(Object.keys(viKeys).sort())
  })

  it('không khóa nào rỗng', () => {
    for (const [key, value] of [...Object.entries(viKeys), ...Object.entries(enKeys)]) {
      expect(value.trim(), key).not.toBe('')
    }
  })
})

describe('isAppLocale', () => {
  it('chấp nhận locale được hỗ trợ', () => {
    expect(isAppLocale('vi')).toBe(true)
    expect(isAppLocale('en')).toBe(true)
  })

  it('từ chối locale lạ, chữ hoa và giá trị không phải chuỗi', () => {
    expect(isAppLocale('fr')).toBe(false)
    expect(isAppLocale('VI')).toBe(false)
    expect(isAppLocale('')).toBe(false)
    expect(isAppLocale(undefined)).toBe(false)
    expect(isAppLocale(['vi'])).toBe(false)
  })
})

describe('mergeMessages (dự phòng khóa thiếu)', () => {
  it('khóa thiếu ở locale phụ lấy từ locale mặc định, khóa có sẵn được giữ', () => {
    const base = { a: { x: 'vi-x', y: 'vi-y' }, b: 'vi-b' }
    const override = { a: { x: 'en-x' } }
    expect(mergeMessages(base, override)).toEqual({ a: { x: 'en-x', y: 'vi-y' }, b: 'vi-b' })
  })

  it('không làm thay đổi đối số đầu vào', () => {
    const base = { a: { x: 'vi-x' } }
    mergeMessages(base, { a: { x: 'en-x' } })
    expect(base).toEqual({ a: { x: 'vi-x' } })
  })
})

describe('resolveLocale và loadMessages', () => {
  it('locale hợp lệ được giữ nguyên', () => {
    expect(resolveLocale('vi')).toBe('vi')
    expect(resolveLocale('en')).toBe('en')
  })

  it('locale lạ, sai chữ hoa hoặc thiếu rơi về locale mặc định vi', () => {
    for (const requested of ['fr', 'EN', 'vi-VN', '', undefined]) {
      expect(resolveLocale(requested), String(requested)).toBe('vi')
    }
  })

  it('tải đúng bản dịch cho từng locale', async () => {
    expect(await loadMessages('vi')).toEqual(vi)
    expect(await loadMessages('en')).toEqual(en)
  })
})
