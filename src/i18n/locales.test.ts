// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { formatDate, formatHotelTime } from '@/features/booking/dates'
import { formatMoney } from '@/features/booking/money'
import { legacyManageTarget } from '@/features/manage-booking/legacy-link'
import { localizedPath } from '@/features/seo/public-routes'
import { fonts } from '@/templates/modern-tropical/fonts'
import { contentLocale, LOCALE_CODES, LOCALES } from './locales'
import { loadMessages } from './messages'
import { routing } from './routing'

// `next/font` chỉ chạy được qua bộ biên dịch của Next.js; build thật kiểm phông (E2E).
vi.mock('next/font/local', () => ({ default: () => ({ style: { fontFamily: 'stub' } }) }))

describe('registry và định tuyến năm locale', () => {
  it('URL: vi không tiền tố, còn lại theo mã phân biệt hoa thường', () => {
    expect(LOCALE_CODES.map((locale) => localizedPath('/rooms', locale))).toEqual([
      '/rooms',
      '/en/rooms',
      '/ja/rooms',
      '/zh-CN/rooms',
      '/ko/rooms',
    ])
    expect(routing.locales).toEqual(LOCALE_CODES)
    expect(routing.alternateLinks).toBe(false)
    expect(legacyManageTarget('/zh-CN/manage')).toBe('/zh-CN/manage-booking')
  })

  it('hợp đồng cũ đọc nội dung của locale mới bằng en; mã Turnstile của zh-CN viết thường', () => {
    expect(LOCALE_CODES.map(contentLocale)).toEqual(['vi', 'en', 'en', 'en', 'en'])
    expect(LOCALES['zh-CN'].turnstile).toBe('zh-cn')
  })

  it('thông điệp của locale mới là bản của chính nó', async () => {
    for (const locale of ['ja', 'zh-CN', 'ko'] as const) {
      const messages = await loadMessages(locale)
      const english = await loadMessages('en')
      expect(messages.states).not.toEqual(english.states)
    }
  })
})

describe('ngày, giờ và tiền', () => {
  it('ngày lịch theo cách viết của từng ngôn ngữ', () => {
    expect(LOCALE_CODES.map((locale) => formatDate('2026-12-07', locale, 'full'))).toEqual([
      'Th 2, 07/12/2026',
      'Mon, 7 Dec 2026',
      '2026年12月7日（月）',
      '2026年12月7日 周一',
      '2026년 12월 7일 (월)',
    ])
    expect(formatDate('2026-12-07', 'ko', 'dayMonth')).toBe('12월 7일')
  })

  it('cùng một thời điểm cho cùng ngày giờ khách sạn ở mọi locale', () => {
    for (const locale of LOCALE_CODES) {
      const { text, zone } = formatHotelTime('2026-12-07T17:30:00Z', 'Asia/Ho_Chi_Minh', locale)
      expect(text).toContain('00:30')
      expect(text).toContain(formatDate('2026-12-08', locale, 'full'))
      expect(zone).toBe('Asia/Ho_Chi_Minh (GMT+7)')
    }
  })

  it('đơn vị tiền luôn là của PMS, không đổi theo locale', () => {
    for (const locale of LOCALE_CODES) {
      const text = formatMoney('1500000', 'VND', locale)
      expect(text).toContain('₫')
      expect(text.replace(/\D/g, '')).toBe('1500000')
    }
  })
})

describe('phông theo locale', () => {
  it('vi và en giữ nguyên, không có tệp phông riêng', () => {
    expect(fonts('vi')).toEqual(fonts('en'))
    expect(fonts('vi').stylesheet).toBeUndefined()
  })

  it.each([
    ['ja', 'MT Noto Sans JP'],
    ['zh-CN', 'MT Noto Sans SC'],
    ['ko', 'MT Noto Sans KR'],
  ] as const)('%s chỉ khai phông của chính nó, thay cả chữ viết tay', (locale, family) => {
    const { variables, stylesheet } = fonts(locale)
    expect(stylesheet).toBe(`/fonts/noto/v1/${locale}.css`)
    expect(variables['--ds-font-body']).toContain(family)
    expect(variables['--ds-font-script']).toBe(variables['--ds-font-body'])
    expect(variables['--ds-font-body']?.match(/MT Noto/g)).toHaveLength(1)
  })
})
