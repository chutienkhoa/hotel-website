import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LOCALE_CODES, type AppLocale } from './locales'

// Đối chiếu từng bộ bản dịch GỐC (chưa trộn dự phòng): đủ khóa, cùng đối số ICU và thẻ, không để nguyên tiếng khác.
// Nhờ đọc tệp gốc, cảnh báo pháp lý và câu đồng ý không thể "đủ" nhờ mượn tiếng Anh hay tiếng Việt.

function flatten(tree: Record<string, unknown>, prefix = ''): Map<string, string> {
  const found = new Map<string, string>()
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') found.set(path, value)
    else for (const entry of flatten(value as Record<string, unknown>, path)) found.set(...entry)
  }
  return found
}

const read = (locale: AppLocale) =>
  flatten(JSON.parse(readFileSync(join(process.cwd(), 'messages', `${locale}.json`), 'utf8')))

/**
 * Đối số ICU và thẻ rich-text của một thông điệp. Ném lỗi khi ngoặc, thẻ lệch hoặc thiếu nhánh `other`. Chỉ `select`
 * giữ kiểu: tiếng Việt và CJK được viết `{count}` ở nơi tiếng Anh cần `plural`.
 */
function signature(message: string): string[] {
  const found = new Set<string>()
  const open: string[] = []
  let at = 0
  const fail = () => {
    throw new Error(`ICU không hợp lệ: ${message}`)
  }
  const until = (stops: string) => {
    const start = at
    while (at < message.length && !stops.includes(message[at]!)) at += 1
    return message.slice(start, at).trim()
  }
  const text = (nested: boolean) => {
    while (at < message.length) {
      const character = message[at]!
      if (character === '}') return nested ? undefined : fail()
      if (character === '{') argument()
      else if (character === '<') {
        const tag = /^<(\/?)([A-Za-z][\w]*)>/.exec(message.slice(at))
        if (tag) {
          const [whole, closing, name] = tag
          if (closing) {
            if (open.pop() !== name) fail()
          } else {
            open.push(name!)
            found.add(`<${name}>`)
          }
          at += whole.length
        } else at += 1
      } else at += 1
    }
    if (nested) fail()
  }
  const argument = () => {
    at += 1
    const name = until(',}')
    if (message[at] === '}') {
      found.add(name)
      at += 1
      return
    }
    at += 1
    const type = until(',}')
    found.add(type === 'select' ? `${name}:select` : name)
    if (!['plural', 'select', 'selectordinal'].includes(type)) {
      until('}')
      at += 1
      return
    }
    at += 1
    const branches: string[] = []
    for (;;) {
      const selector = until('{}')
      if (message[at] === '}') break
      if (message[at] !== '{') fail()
      branches.push(selector)
      at += 1
      text(true)
      at += 1
    }
    at += 1
    if (!branches.includes('other')) fail()
  }
  text(false)
  if (open.length > 0) fail()
  return [...found].sort()
}

const english = read('en')
const CJK_SCRIPT: Partial<Record<AppLocale, RegExp>> = {
  ja: /[぀-ヿ㐀-鿿]/,
  'zh-CN': /[㐀-鿿]/,
  ko: /[가-힯]/,
}
/** Chuỗi được phép không có chữ CJK: chỉ gồm đối số, số, ký hiệu, tên riêng hay thuật ngữ giữ nguyên. */
const LATIN_ONLY =
  /^(?:\{[^{}]*\}|[\d\s\p{P}\p{S}]|VietQR|QR|VND|SWIFT|TV|km|Email|E-mail|Google Maps|Wi-?Fi|OK)+$/u

describe.each(LOCALE_CODES)('bản dịch %s', (locale) => {
  it('đủ đúng tập khóa, không khóa nào rỗng', () => {
    const messages = read(locale)
    expect([...messages.keys()]).toEqual([...english.keys()])
    expect([...messages].filter(([, value]) => value.trim() === '')).toEqual([])
  })

  it('giữ nguyên đối số ICU và thẻ của bản tiếng Anh', () => {
    const different = [...read(locale)]
      .filter(([key, value]) => String(signature(value)) !== String(signature(english.get(key)!)))
      .map(([key]) => key)
    expect(different).toEqual([])
  })

  const script = CJK_SCRIPT[locale]
  it.runIf(script)('không để nguyên chữ tiếng Anh hay tiếng Việt', () => {
    const untranslated = [...read(locale)]
      .filter(([, value]) => !script!.test(value) && !LATIN_ONLY.test(value))
      .map(([key, value]) => `${key} = ${value}`)
    expect(untranslated).toEqual([])
  })
})
