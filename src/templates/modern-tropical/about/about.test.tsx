import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AboutContent } from '@/features/content/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { AboutView } from './AboutView'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { about: text } = MESSAGES.vi
const photo = (n: number) => ({ src: `/media/gallery/p${n}?v=1&variant=detail`, alt: `Ảnh ${n}` })
const full: AboutContent = {
  story: {
    title: { text: 'Một mái nhà bên biển' },
    body: { text: 'Đoạn một.\n\nĐoạn hai.' },
    image: photo(1),
  },
  features: [
    { title: 'Không gian lưu trú', icon: 'HOUSE', description: 'Mô tả một' },
    { title: 'Phong cách thiết kế', icon: 'KHOA_LA' },
    { title: 'Trải nghiệm nghỉ dưỡng' },
  ],
  hospitality: {
    title: { text: 'Một kỳ nghỉ đáng nhớ' },
    body: { text: 'Giới thiệu dịch vụ' },
    image: photo(2),
    commitments: [{ text: 'Một' }, { text: 'Hai', lang: 'vi' }],
  },
  quote: { text: 'Khẩu hiệu' },
}
const render = (content: AboutContent, locale: 'vi' | 'en' = 'vi') =>
  renderIntl(
    <AboutView
      content={content}
      hotelName="Khách sạn A"
      image={{ src: '/instance/hero/about.webp' }}
      contact={{ href: 'tel:+84900000000', external: true }}
    />,
    locale,
  )
const headings = (level: number) =>
  screen.queryAllByRole('heading', { level }).map((heading) => heading.textContent)

describe('trang Giới thiệu Modern Tropical', () => {
  it('đủ dữ liệu: banner chuẩn, bốn dải theo thứ tự mockup, chữ của khách sạn', () => {
    const { container } = render(full)
    expect(headings(1)).toEqual(['Giới thiệu Khách sạn A'])
    const hero = container.querySelector('.mt-hero')
    expect(hero?.classList.contains('mt-hero-page')).toBe(true)
    expect(hero?.getAttribute('data-header')).toBe('transparent')
    expect(headings(2)).toEqual([
      'Một mái nhà bên biển',
      text.features.title,
      'Một kỳ nghỉ đáng nhớ',
    ])
    // Ba tiêu đề mục: phông chung, đậm 600, 42px từ desktop.
    for (const heading of screen.getAllByRole('heading', { level: 2 })) {
      expect(heading.classList).toContain('font-semibold')
      expect(heading.classList).toContain('xl:text-[42px]')
    }
    const features = within(screen.getByRole('region', { name: text.features.title }))
    expect(features.getByText(text.features.eyebrow)).toBeTruthy()
    expect(
      features.getByText(text.features.description.replace('{hotel}', 'Khách sạn A')),
    ).toBeTruthy()
    expect(headings(3)).toEqual([
      'Không gian lưu trú',
      'Phong cách thiết kế',
      'Trải nghiệm nghỉ dưỡng',
    ])
    expect(screen.getByText(text.story.eyebrow)).toBeTruthy()
    const story = screen.getByRole('region', { name: 'Một mái nhà bên biển' })
    expect(
      [...story.querySelectorAll('div[class*="space-y"] > p')].map((p) => p.textContent),
    ).toEqual(['Đoạn một.', 'Đoạn hai.'])
    const stay = within(screen.getByRole('region', { name: 'Một kỳ nghỉ đáng nhớ' }))
    expect(stay.getByText('Giới thiệu dịch vụ')).toBeTruthy()
    expect(stay.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Một', 'Hai'])
    expect(stay.getByText('Hai').getAttribute('lang')).toBe('vi')
    expect(screen.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      'Ảnh 1',
      'Ảnh 2',
    ])
    const quote = container.querySelector('blockquote p')
    expect(quote?.textContent).toBe('“Khẩu hiệu”')
    expect(quote?.classList.contains('mt-quote-text')).toBe(true)
    expect(container.querySelector('form')).toBeNull()
  })

  it.each([
    ['vi', '/rooms'],
    ['en', '/en/rooms'],
  ] as const)('nút phòng nghỉ (%s) sang danh mục phòng đúng ngôn ngữ', (locale, href) => {
    render(full, locale)
    const stay = within(screen.getByRole('region', { name: 'Một kỳ nghỉ đáng nhớ' }))
    const cta = stay.getByRole('link', { name: MESSAGES[locale].about.stay.cta })
    expect(cta.getAttribute('href')).toBe(href)
  })

  it('dải thiếu dữ liệu thì ẩn, không chèn nội dung thay thế', () => {
    const { container } = render({ features: [], quote: { text: 'Khẩu hiệu' } })
    expect(headings(2)).toEqual([])
    expect(container.querySelector('ul')).toBeNull()
    expect(screen.queryByRole('link', { name: text.stay.cta })).toBeNull()
    expect(container.querySelector('blockquote')).toBeTruthy()
    expect(screen.queryByText(text.empty.title)).toBeNull()
  })

  it('mục không có tiêu đề: eyebrow làm tiêu đề; không ảnh: chữ chiếm cả hàng', () => {
    render({ features: [], story: { body: { text: 'Chỉ có chữ' } } })
    expect(headings(2)).toEqual([text.story.eyebrow])
    expect(screen.queryAllByRole('img')).toEqual([])
    const band = screen.getByRole('region', { name: text.story.eyebrow }).firstElementChild
    expect(band?.className).not.toContain('grid-cols')
  })

  it('không có nội dung: banner và thông báo kèm liên hệ', () => {
    render({ features: [] })
    expect(headings(1)).toEqual(['Giới thiệu Khách sạn A'])
    expect(headings(2)).toEqual([text.empty.title])
    expect(screen.getByRole('link').getAttribute('href')).toBe('tel:+84900000000')
  })
})
