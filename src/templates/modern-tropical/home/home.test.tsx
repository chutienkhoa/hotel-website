import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { HomeContent } from '@/features/home/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { HeroBanner } from '../HeroBanner'
import { HomeView } from './HomeView'
import { RoomsSection } from './RoomsSection'
import { StorySection } from './StorySection'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { home, search } = MESSAGES.vi

const full: HomeContent = {
  hero: { title: 'Tiêu đề', description: 'Mô tả' },
  highlights: [{ text: 'Gần biển' }, { text: 'Wi-Fi miễn phí' }],
  about: 'Đoạn giới thiệu <b>không phải HTML</b>',
  amenities: [],
  gallery: [{ src: '/instance/gallery/a.webp', alt: 'Hồ bơi' }],
  location: { address: '1 Đường Biển', mapUrl: 'https://maps.example/a' },
}
const empty: HomeContent = {
  hero: { title: 'Chỉ có tiêu đề' },
  highlights: [],
  amenities: [],
  gallery: [],
}

const OPEN = { kind: 'book', href: '/rooms' } as const

const sectionTitles = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('trang chủ Modern Tropical', () => {
  it('đủ mục theo thứ tự M01, một H1', () => {
    renderIntl(<HomeView booking={OPEN} content={full} rooms={null} />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(sectionTitles()).toEqual([
      search.title,
      home.highlights.title,
      home.story.title,
      home.gallery.title,
      home.location.title,
    ])
  })

  it('điểm nổi bật: icon theo khóa, mô tả ngắn; chưa cấu hình thì icon lá chung và chỉ tiêu đề', () => {
    const highlights = [
      { text: 'Gần biển', icon: 'BEACH', description: 'Vài bước chân' },
      { text: 'Yên tĩnh' },
      {
        text: 'Phòng sáng',
        icon: 'BED',
        description: 'Nhiều ánh sáng',
        descriptionLang: 'vi' as const,
      },
    ]
    renderIntl(<HomeView booking={OPEN} content={{ ...empty, highlights }} rooms={null} />)
    const items = within(screen.getByRole('region', { name: home.highlights.title })).getAllByRole(
      'listitem',
    )
    const icons = items.map((item) => item.querySelector('svg')?.getAttribute('class') ?? '')
    expect(icons[0]).toContain('lucide-waves')
    expect(icons[1]).toContain('lucide-leaf')
    expect(icons[2]).toContain('lucide-bed-double')
    expect(items.map((item) => item.querySelectorAll('p').length)).toEqual([2, 1, 2])
    expect(items[2]?.querySelectorAll('p')[1]?.getAttribute('lang')).toBe('vi')
  })

  it('không dữ liệu tùy chọn: chỉ còn banner và thanh tìm phòng', () => {
    renderIntl(<HomeView booking={OPEN} content={empty} rooms={null} />)
    expect(sectionTitles()).toEqual([search.title])
    expect(screen.queryAllByRole('link')).toEqual([])
    expect(screen.queryAllByRole('img')).toEqual([])
  })

  it('thanh tìm phòng hoạt động: biểu mẫu tới trang phòng, không điền sẵn ngày, 2 người lớn', () => {
    const { container } = renderIntl(<HomeView booking={OPEN} content={empty} rooms={null} />)
    const form = container.querySelector('form')
    expect(form?.getAttribute('action')).toBe('/rooms')
    expect(screen.getByRole('button', { name: search.submit }).matches(':disabled')).toBe(false)
    expect(screen.getByRole('button', { name: new RegExp(search.checkIn) }).textContent).toContain(
      search.selectDate,
    )
    expect(screen.getByRole('button', { name: new RegExp(search.guests) }).textContent).toContain(
      '2 người lớn, 0 trẻ em',
    )
    // Không ngày mẫu của mockup.
    expect(container.textContent).not.toMatch(/\d{2}\/\d{2}/)
  })

  it('đặt trực tuyến đóng: mọi ô vô hiệu, thông báo và liên hệ', () => {
    const { container } = renderIntl(
      <HomeView
        booking={{ kind: 'contact', href: 'tel:0900000000', external: true }}
        content={empty}
        rooms={null}
      />,
    )
    for (const control of container.querySelectorAll('button, input, select')) {
      expect(control.matches(':disabled')).toBe(true)
    }
    expect(screen.getByText(MESSAGES.vi.states.bookingClosed.title)).toBeTruthy()
    expect(
      screen.getByRole('link', { name: MESSAGES.vi.shell.cta.contactToBook }).getAttribute('href'),
    ).toBe('tel:0900000000')
  })

  it('văn bản của PMS hiển thị nguyên văn, không thành HTML', () => {
    const { container } = renderIntl(<HomeView booking={OPEN} content={full} rooms={null} />)
    expect(screen.getByText(full.about ?? '')).toBeTruthy()
    expect(container.querySelector('p b')).toBeNull()
  })

  it('liên kết: bản đồ mở tab mới an toàn; trang đích đúng', () => {
    renderIntl(<HomeView booking={OPEN} content={full} rooms={null} />)
    const map = screen.getByRole('link', { name: new RegExp(home.location.directions) })
    expect(map.getAttribute('href')).toBe('https://maps.example/a')
    expect(map.getAttribute('target')).toBe('_blank')
    expect(map.getAttribute('rel')).toBe('noopener noreferrer')
    expect(map.textContent).toContain(home.location.newTab)
    expect(screen.getByRole('link', { name: home.story.cta }).getAttribute('href')).toBe('/about')
    expect(screen.getByRole('link', { name: home.gallery.viewMore }).getAttribute('href')).toBe(
      '/gallery',
    )
  })

  it('vị trí chỉ có địa chỉ thì không có nút chỉ đường', () => {
    renderIntl(
      <HomeView
        booking={OPEN}
        content={{ ...empty, location: { address: 'Chỉ địa chỉ' } }}
        rooms={null}
      />,
    )
    expect(screen.getByText('Chỉ địa chỉ')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('hero eyebrow và slogan (UI-01)', () => {
  const hero = {
    title: 'Tiêu đề',
    eyebrow: 'Dòng dẫn',
    description: 'Mô tả',
    slogan: 'Dòng một\nDòng hai',
  }

  it('theo thứ tự eyebrow, H1, mô tả, slogan; giữ xuống dòng', () => {
    const { container } = renderIntl(
      <HomeView booking={OPEN} content={{ ...empty, hero }} rooms={null} />,
    )
    const copy = container.querySelector('.mt-hero-copy')
    expect([...(copy?.children ?? [])].map((node) => node.textContent)).toEqual([
      'Dòng dẫn',
      'Tiêu đề',
      'Mô tả',
      'Dòng một\nDòng hai',
    ])
    expect(copy?.querySelector('.mt-hero-slogan-text')?.textContent).toBe(hero.slogan)
  })

  it('thiếu thì không dựng phần tử nào', () => {
    const { container } = renderIntl(<HomeView booking={OPEN} content={empty} rooms={null} />)
    expect(container.querySelector('.mt-hero-copy')?.children).toHaveLength(1)
    expect(container.querySelector('.mt-hero-slogan, .mt-hero-eyebrow')).toBeNull()
  })

  it('chữ dùng bản gốc mang lang="vi"', () => {
    const { container } = renderIntl(
      <HomeView
        booking={OPEN}
        content={{ ...empty, hero: { ...hero, sloganLang: 'vi' } }}
        rooms={null}
      />,
    )
    expect(container.querySelector('.mt-hero-slogan')?.getAttribute('lang')).toBe('vi')
    expect(container.querySelector('.mt-hero-eyebrow')?.hasAttribute('lang')).toBe(false)
  })
})

describe('khối giới thiệu và lưới tiện ích (UI-03)', () => {
  const items = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      icon: 'WIFI',
      title: `Tiện ích ${i}`,
      description: `Mô tả ${i}`,
    }))

  it('không tiện ích: không lưới; tiêu đề, đoạn và nút vẫn cùng một khối bên trái', () => {
    const { container } = renderIntl(<StorySection about="Giới thiệu" amenities={[]} />)
    expect(screen.queryByRole('list')).toBeNull()
    const block = screen.getByText('Giới thiệu').closest('.xl\\:col-start-2')
    expect(block).toBeTruthy()
    expect(block?.contains(screen.getByRole('heading', { level: 2 }))).toBe(true)
    expect(block?.contains(screen.getByRole('link', { name: home.story.cta }))).toBe(true)
    expect(container.querySelector('.xl\\:col-start-3')).toBeNull()
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it.each([1, 3, 6])('%i tiện ích: lưới bên phải, khối chữ giữ chỗ', (count) => {
    renderIntl(<StorySection about="Giới thiệu" amenities={items(count)} />)
    const grid = screen.getByRole('list', { name: home.story.amenities })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(count)
    expect(grid.closest('.xl\\:col-start-3')).toBeTruthy()
    expect(grid.className).toContain('md:grid-cols-3')
    const block = screen.getByText('Giới thiệu').closest('.xl\\:col-start-2')
    expect(block?.contains(screen.getByRole('link', { name: home.story.cta }))).toBe(true)
  })

  it('mỗi mục có icon trang trí theo khóa, khóa lạ dùng hình chung; chữ bản gốc mang lang', () => {
    const { container } = renderIntl(
      <StorySection
        amenities={[
          { icon: 'BREAKFAST', title: 'Bữa sáng', titleLang: 'vi' },
          { icon: 'KHOA_MOI', title: 'Mục mới' },
          { icon: 'toString', title: 'Khóa trùng thuộc tính' },
        ]}
      />,
    )
    const icons = [...container.querySelectorAll('li svg')]
    expect(icons.map((icon) => icon.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true'])
    expect(icons[0].getAttribute('class')).toContain('lucide-coffee')
    expect(icons[1].getAttribute('class')).toContain('lucide-sparkles')
    expect(icons[2].getAttribute('class')).toContain('lucide-sparkles')
    expect(screen.getByText('Bữa sáng').getAttribute('lang')).toBe('vi')
  })

  it('không đoạn giới thiệu và không tiện ích: ẩn cả dải', () => {
    const { container } = renderIntl(<StorySection amenities={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('phòng nổi bật', () => {
  const room = {
    slug: 'double',
    name: 'Phòng đôi',
    capacity: 2,
    description: 'Mô tả phòng',
    image: { src: '/media/room-types/double/id?v=1', alt: 'Ảnh phòng đôi' },
  }

  it('thẻ có tên, sức chứa, mô tả, "Xem chi tiết", không giá', () => {
    const { container } = renderIntl(<RoomsSection state={{ kind: 'ready', rooms: [room] }} />)
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Phòng đôi')
    expect(screen.getByRole('link', { name: 'Phòng đôi' }).getAttribute('href')).toBe(
      '/rooms/double',
    )
    expect(screen.getByText('Mô tả phòng')).toBeTruthy()
    expect(screen.getByText(home.rooms.viewDetails)).toBeTruthy()
    expect(screen.getByRole('link', { name: home.rooms.viewAll }).getAttribute('href')).toBe(
      '/rooms',
    )
    expect(container.textContent).not.toMatch(/VND|₫/)
  })

  it('không phòng công bố: ẩn cả mục', () => {
    const { container } = renderIntl(<RoomsSection state={{ kind: 'ready', rooms: [] }} />)
    expect(container.innerHTML).toBe('')
  })

  it('lỗi đọc danh sách: giữ tiêu đề, thông báo ngắn, không liên kết', () => {
    renderIntl(<RoomsSection state={{ kind: 'error' }} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(home.rooms.title)
    expect(screen.getByText(home.rooms.error)).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('cỡ tiêu đề banner trang chủ (ADR 027)', () => {
  const heading = (title: string, size: 'home' | 'page') => {
    renderIntl(<HeroBanner title={title} size={size} />)
    return screen.getByRole('heading', { name: title })
  }

  it.each([
    [18, null],
    [48, null],
    [49, 'true'],
    [80, 'true'],
  ])('tiêu đề %i ký tự: data-long = %s', (length, long) => {
    expect(heading('ữ'.repeat(length), 'home').getAttribute('data-long')).toBe(long)
  })

  it('trang khác đã dùng cỡ nhỏ nên không đánh dấu', () => {
    expect(heading('ữ'.repeat(80), 'page').hasAttribute('data-long')).toBe(false)
  })
})
