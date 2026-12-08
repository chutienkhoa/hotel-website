import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'
import { toContactContent } from './view-model'

const fixture = (name: string): WebsiteContentLocalizedResponse =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const vietnamese = () => fixture('website-content.localized-vi.contact')

const view = (data: WebsiteContentLocalizedResponse) =>
  toContactContent({
    contact: data.contact,
    localization: data.localization,
    receptionHours: data.content.receptionHours,
    mapUrl: data.content.mapUrl,
    privacyText: data.content.privacyText,
  })

describe('view model trang Liên hệ (ADR 030)', () => {
  it('nội dung lấy từ khối contact; ảnh qua route cùng origin', () => {
    const content = view(vietnamese())
    expect(content.intro.title).toEqual({ text: 'Giữ liên lạc cùng chúng tôi' })
    expect(content.image).toEqual({
      src: '/media/gallery/d1e2f3a4-0000-4000-8000-000000000021?v=1&variant=detail',
      alt: 'Hồ bơi giữa hàng dừa',
    })
    expect(content.features.map((item) => [item.icon, item.title.text])).toEqual([
      ['HEADSET', 'Hỗ trợ thân thiện'],
      ['BOLT', 'Phản hồi nhanh'],
      ['CALENDAR', 'Giải đáp đặt phòng'],
      ['INFO', 'Thông tin lưu trú'],
    ])
    expect(content.inquiryAvailable).toBe(true)
  })

  it('chữ dùng bản gốc mang lang theo đúng vị trí PMS', () => {
    const data = vietnamese()
    const content = view({
      ...data,
      localization: {
        locale: 'en',
        fallbackFields: [
          'contact.intro.body',
          'contact.image.altText',
          'contact.features[2].description',
          'receptionHours',
        ],
      },
    })
    expect(content.intro.title?.lang).toBeUndefined()
    expect(content.intro.body?.lang).toBe('vi')
    expect(content.image?.lang).toBe('vi')
    expect(content.features.map((item) => item.description?.lang)).toEqual([
      undefined,
      undefined,
      'vi',
      undefined,
    ])
    expect(content.receptionHours?.lang).toBe('vi')
  })

  it('chưa có giờ lễ tân thì không có dòng nào; không mặc định giờ', () => {
    const data = vietnamese()
    for (const receptionHours of [null, '', '   ']) {
      expect(view({ ...data, content: { ...data.content, receptionHours } }).receptionHours).toBe(
        undefined,
      )
    }
  })

  it('PMS không trả khối contact: trống và không có biểu mẫu', () => {
    const data = vietnamese()
    delete data.contact
    const content = view(data)
    expect(content).toMatchObject({ intro: {}, features: [], inquiryAvailable: false })
    expect(content.image).toBeUndefined()
  })

  it('liên kết quyền riêng tư chỉ có khi văn bản đã công bố (ADR 031)', () => {
    const data = vietnamese()
    expect(view(data).privacyPublished).toBe(true)
    for (const privacyText of [null, '', ' \n ']) {
      expect(view({ ...data, content: { ...data.content, privacyText } }).privacyPublished).toBe(
        false,
      )
    }
  })

  it.each(['http://maps.example/a', 'javascript:alert(1)', 'https://user:pw@maps.example/a', ''])(
    'mapUrl không an toàn bị bỏ: %j',
    (mapUrl) => {
      const data = vietnamese()
      expect(view({ ...data, content: { ...data.content, mapUrl } }).mapUrl).toBeUndefined()
    },
  )
})
