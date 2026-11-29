import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { HomeContent } from '@/features/home/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { HeroBanner } from '../HeroBanner'
import { HomeView } from './HomeView'
import { RoomsSection } from './RoomsSection'
import { StorySection } from './StorySection'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { home } = MESSAGES.vi

const full: HomeContent = {
  hero: { title: 'Tiêu đề', description: 'Mô tả' },
  highlights: ['Gần biển', 'Wi-Fi miễn phí'],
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

const sectionTitles = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('trang chủ Modern Tropical', () => {
  it('đủ mục theo thứ tự M01, một H1', () => {
    renderIntl(<HomeView content={full} rooms={null} />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(sectionTitles()).toEqual([
      home.search.title,
      home.highlights.title,
      home.story.title,
      home.gallery.title,
      home.location.title,
    ])
  })

  it('không dữ liệu tùy chọn: chỉ còn banner và thanh tìm phòng', () => {
    renderIntl(<HomeView content={empty} rooms={null} />)
    expect(sectionTitles()).toEqual([home.search.title])
    expect(screen.queryAllByRole('link')).toEqual([])
    expect(screen.queryAllByRole('img')).toEqual([])
  })

  it('thanh tìm phòng chỉ trình bày: mọi điều khiển bị vô hiệu, không form, có thông báo', () => {
    const { container } = renderIntl(<HomeView content={empty} rooms={null} />)
    const controls = container.querySelectorAll<HTMLInputElement>('input, select, button')
    expect(controls).toHaveLength(4)
    for (const control of controls) expect(control.matches(':disabled')).toBe(true)
    expect(container.querySelector('form, a[href]')).toBeNull()
    const group = screen.getByRole('group')
    const described = group.getAttribute('aria-describedby') ?? ''
    expect(document.getElementById(described)?.textContent).toBe(home.search.unavailable)
    // Không ngày hay số khách mẫu của mockup.
    for (const input of container.querySelectorAll('input')) expect(input.value).toBe('')
  })

  it('văn bản của PMS hiển thị nguyên văn, không thành HTML', () => {
    const { container } = renderIntl(<HomeView content={full} rooms={null} />)
    expect(screen.getByText(full.about ?? '')).toBeTruthy()
    expect(container.querySelector('p b')).toBeNull()
  })

  it('liên kết: bản đồ mở tab mới an toàn; trang đích đúng', () => {
    renderIntl(<HomeView content={full} rooms={null} />)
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
      <HomeView content={{ ...empty, location: { address: 'Chỉ địa chỉ' } }} rooms={null} />,
    )
    expect(screen.getByText('Chỉ địa chỉ')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('khối giới thiệu và lưới tiện nghi', () => {
  it('chưa có tiện nghi: không lưới, đoạn giới thiệu sang cột phải', () => {
    const { container } = renderIntl(<StorySection about="Giới thiệu" amenities={[]} />)
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.getByText('Giới thiệu').closest('.xl\\:col-start-3')).toBeTruthy()
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it.each([1, 2, 5, 6, 9])('lưới nhận %i tiện nghi', (count) => {
    const amenities = Array.from({ length: count }, (_, i) => ({ title: `Tiện nghi ${i}` }))
    renderIntl(<StorySection about="Giới thiệu" amenities={amenities} />)
    const grid = screen.getByRole('list', { name: home.story.amenities })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(count)
    expect(screen.getByText('Giới thiệu').closest('.xl\\:col-start-2')).toBeTruthy()
  })

  it('không đoạn giới thiệu và không tiện nghi: ẩn cả dải', () => {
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

describe('cỡ tiêu đề banner trang chủ', () => {
  const classOf = (title: string) => {
    renderIntl(<HeroBanner title={title} header="transparent" size="home" />)
    return screen.getByRole('heading', { name: title }).className
  }

  it.each([
    [18, 'xl:text-[84px]'],
    [19, 'xl:text-[64px]'],
    [24, 'xl:text-[64px]'],
    [25, 'xl:text-[56px]'],
    [48, 'xl:text-[56px]'],
    [49, 'xl:text-[44px]'],
    [80, 'xl:text-[44px]'],
  ])('tiêu đề %i ký tự dùng %s', (length, size) => {
    expect(classOf('ữ'.repeat(length))).toContain(size)
  })
})
