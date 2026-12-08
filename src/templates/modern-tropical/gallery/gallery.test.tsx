import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { GalleryPage } from '@/features/website-config/gallery-view'
import { MESSAGES, renderIntl } from '@/test/render'
import { GalleryView } from './GalleryView'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { gallery: text } = MESSAGES.vi
const photo = (n: number, category?: string) => ({
  src: `/instance/gallery/${n}.webp`,
  alt: `Ảnh ${n}`,
  category,
})
const page: GalleryPage = {
  categories: [
    { id: 'pool', label: 'Hồ bơi' },
    { id: 'rooms', label: 'Phòng' },
  ],
  images: [photo(1, 'pool'), photo(2, 'rooms'), photo(3), photo(4, 'pool')],
}
const render = (gallery: GalleryPage, locale: 'vi' | 'en' = 'vi') =>
  renderIntl(
    <GalleryView
      gallery={gallery}
      hotelName="Khách sạn A"
      contact={{ href: 'tel:+84900000000', external: true }}
    />,
    locale,
  )
const alts = () => screen.queryAllByRole('img').map((image) => image.getAttribute('alt'))

describe('thư viện ảnh Modern Tropical (M10)', () => {
  it('một H1, tiêu đề giữa trang, mọi ảnh theo thứ tự; ảnh không bấm được', () => {
    const { container } = render(page)
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      text.title,
    ])
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(text.heading)
    expect(alts()).toEqual(['Ảnh 1', 'Ảnh 2', 'Ảnh 3', 'Ảnh 4'])
    expect(container.querySelector('li a, li button')).toBeNull()
  })

  it.each(['vi', 'en'] as const)('phần mở đầu (%s): eyebrow, tiêu đề đậm 600, mô tả', (locale) => {
    render(page, locale)
    const intro = MESSAGES[locale].gallery
    const section = within(screen.getByRole('region', { name: intro.heading }))
    expect(section.getByText(intro.eyebrow).classList.contains('uppercase')).toBe(true)
    const heading = section.getByRole('heading', { level: 2 })
    expect(heading.classList).toContain('font-semibold')
    expect(heading.classList).toContain('xl:text-[42px]')
    expect(section.getByText(intro.lead).className).toContain('max-w-[600px]')
  })

  it('chip lọc tại chỗ, báo số ảnh; "Tất cả" trả lại đủ ảnh', () => {
    render(page)
    const chips = within(screen.getByRole('group', { name: text.filterLabel }))
    expect(chips.getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      text.all,
      'Hồ bơi',
      'Phòng',
    ])
    expect(chips.getByRole('button', { name: text.all }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(chips.getByRole('button', { name: 'Hồ bơi' }))
    expect(alts()).toEqual(['Ảnh 1', 'Ảnh 4'])
    expect(screen.getByText('2 ảnh').getAttribute('aria-live')).toBe('polite')
    expect(chips.getByRole('button', { name: 'Hồ bơi' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(chips.getByRole('button', { name: text.all }))
    expect(alts()).toHaveLength(4)
  })

  it('ô lưới theo chu kỳ của tập đang hiện, không theo vị trí gốc', () => {
    render(page)
    const shares = () =>
      [...document.querySelectorAll<HTMLElement>('.mt-mosaic > li')].map((item) =>
        item.style.getPropertyValue('--mt-share'),
      )
    const all = shares()
    // Ba ô của một hàng chiếm trọn hàng.
    expect(all.slice(0, 3).reduce((sum, value) => sum + Number(value), 0)).toBeCloseTo(1)
    fireEvent.click(screen.getByRole('button', { name: 'Hồ bơi' }))
    expect(shares()).toEqual(all.slice(0, 2))
  })

  it('không danh mục thì không có hàng chip', () => {
    render({ categories: [], images: page.images })
    expect(screen.queryByRole('group')).toBeNull()
    expect(alts()).toHaveLength(4)
  })

  it('không ảnh: thông báo và liên hệ khách sạn, không chip, không lưới', () => {
    render({ categories: [], images: [] })
    expect(screen.getByRole('heading', { level: 2, name: text.empty.title })).toBeTruthy()
    expect(screen.getByRole('link', { name: MESSAGES.vi.rooms.contactHotel })).toBeTruthy()
    expect(document.querySelector('.mt-mosaic')).toBeNull()
  })
})
