import { fireEvent, screen } from '@testing-library/react'
import { isValidElement, Suspense, type ComponentProps, type ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { HomeContent } from '@/features/home/view-model'
import { HomeView } from '@/templates/modern-tropical/home/HomeView'
import { RoomsSection } from '@/templates/modern-tropical/home/RoomsSection'
import { MESSAGES, renderIntl } from '@/test/render'
import HomePage, { generateMetadata } from './(home)/page'
import UnknownPage from './[...rest]/page'
import ErrorBoundary from './error'
import NotFound from './not-found'

const { loadSite, loadHome, loadRoomHighlights, isDocumentLoad } = vi.hoisted(() => ({
  loadSite: vi.fn(),
  loadHome: vi.fn(),
  loadRoomHighlights: vi.fn(),
  isDocumentLoad: vi.fn(),
}))
vi.mock('@/features/navigation/document-load', () => ({ isDocumentLoad }))
vi.mock('@/features/website-config/load-site', () => ({ loadSite }))
vi.mock('@/features/home/load-home', () => ({ loadHome, loadRoomHighlights }))
// Metadata đọc cấu hình để biết locale nào được lập chỉ mục; hợp đồng cũ không gọi PMS.
vi.mock('@/lib/config/server', () => ({
  getServerConfig: () => ({ pmsLocalizationVersion: 1, publishedLocales: ['vi', 'en'] }),
}))
vi.mock('next/font/local', () => ({ default: () => ({ style: { fontFamily: 'stub' } }) }))
vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { states, home } = MESSAGES.vi

const params = Promise.resolve({ locale: 'vi' })
const ready = {
  kind: 'ready',
  site: {
    hotelName: 'Khách sạn A',
    tagline: 'Khẩu hiệu A',
    templateCode: 'modern-tropical',
    bookingEnabled: false,
    contact: {},
  },
}
const content: HomeContent = {
  hero: { title: 'Tiêu đề công bố', description: 'Khẩu hiệu A' },
  highlights: [],
  about: 'Giới thiệu A',
  amenities: [],
  gallery: [],
}

describe('trang chủ (FE-04)', () => {
  it('banner lấy tiêu đề từ nội dung công bố; chưa có ảnh thì header nền kem', async () => {
    loadSite.mockResolvedValue(ready)
    loadHome.mockResolvedValue({ kind: 'ready', content })
    const page = await HomePage({ params })
    expect(loadHome).toHaveBeenCalledWith(ready.site, 'vi')
    // Phần phòng là component bất đồng bộ (stream ở server): thay bằng `null` khi dựng trong jsdom.
    if (!isValidElement<ComponentProps<typeof HomeView>>(page)) throw new Error('thiếu nội dung')
    const { container } = renderIntl(<HomeView {...page.props} rooms={null} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Tiêu đề công bố')
    expect(container.querySelector('section')?.getAttribute('data-header')).toBe('solid')
  })

  it.each([
    ['tải cả tài liệu: mục phòng stream riêng với khung chờ', true],
    ['chuyển trang client-side: chờ đủ dữ liệu, không có khung chờ nào', false],
  ])('%s', async (_name, documentLoad) => {
    loadSite.mockResolvedValue(ready)
    loadHome.mockResolvedValue({ kind: 'ready', content })
    isDocumentLoad.mockResolvedValue(documentLoad)
    const state = { kind: 'ready', rooms: [] }
    loadRoomHighlights.mockClear().mockResolvedValue(state)
    const page = await HomePage({ params })
    if (!isValidElement<ComponentProps<typeof HomeView>>(page)) throw new Error('thiếu nội dung')
    const rooms = page.props.rooms as ReactElement<{ state?: unknown }>
    // Số lời gọi PMS như nhau ở hai cách dựng.
    expect(loadRoomHighlights).toHaveBeenCalledTimes(1)
    expect(rooms.type).toBe(documentLoad ? Suspense : RoomsSection)
    if (!documentLoad) expect(rooms.props.state).toBe(state)
  })

  it('metadata của trang có dữ liệu: canonical, hreflang và được lập chỉ mục', async () => {
    loadSite.mockResolvedValue(ready)
    loadHome.mockResolvedValue({ kind: 'ready', content })
    await expect(generateMetadata({ params })).resolves.toMatchObject({
      description: 'Giới thiệu A',
      alternates: { canonical: '/', languages: { vi: '/', en: '/en', 'x-default': '/' } },
      robots: { index: true, follow: true },
    })
  })

  it('nội dung công bố lỗi: gián đoạn trong vỏ, không tải phòng, giữ noindex của layout', async () => {
    loadSite.mockResolvedValue(ready)
    loadHome.mockResolvedValue({ kind: 'unavailable' })
    renderIntl(<>{await HomePage({ params })}</>)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(home.unavailable.title)
    // `href` rỗng trỏ lại trang đang mở; testing-library không coi đó là vai trò `link`.
    expect(screen.getByText(states.retry).closest('a')?.getAttribute('href')).toBe('')
    expect(loadRoomHighlights).not.toHaveBeenCalled()
    await expect(generateMetadata({ params })).resolves.toEqual({})
  })

  it('cấu hình site lỗi: trang tự hiện gián đoạn, không để trống (layout không render lại)', async () => {
    loadSite.mockResolvedValue({ kind: 'unavailable' })
    loadHome.mockClear()
    loadRoomHighlights.mockClear()
    renderIntl(<>{await HomePage({ params })}</>)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(home.unavailable.title)
    expect(screen.getByText(states.retry).closest('a')?.getAttribute('href')).toBe('')
    expect(loadHome).not.toHaveBeenCalled()
    expect(loadRoomHighlights).not.toHaveBeenCalled()
    await expect(generateMetadata({ params })).resolves.toEqual({})
  })

  it('locale lạ: trang không dựng nội dung và không gọi PMS', async () => {
    loadSite.mockClear()
    await expect(HomePage({ params: Promise.resolve({ locale: 'fr' }) })).resolves.toBeNull()
    expect(loadHome).not.toHaveBeenCalledWith(expect.anything(), 'fr')
  })
})

describe('không tìm thấy và lỗi (K-16, K-17)', () => {
  it('đường dẫn lạ gọi notFound()', () => {
    expect(() => UnknownPage()).toThrow()
  })

  it('trang không tìm thấy dẫn về trang chủ và danh sách phòng', () => {
    renderIntl(<NotFound />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(states.notFound.title)
    expect(screen.getByRole('link', { name: states.backHome }).getAttribute('href')).toBe('/')
    expect(screen.getByRole('link', { name: states.viewRooms }).getAttribute('href')).toBe('/rooms')
  })

  it('lỗi ngoài dự kiến: thử lại được, không lộ thông điệp nội bộ', () => {
    const retry = vi.fn()
    const { container } = renderIntl(
      <ErrorBoundary error={new Error('chi tiết nội bộ 500')} retry={retry} />,
    )
    expect(container.textContent).not.toContain('chi tiết nội bộ')
    fireEvent.click(screen.getByRole('button', { name: states.retry }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
