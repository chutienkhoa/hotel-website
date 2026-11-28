import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MESSAGES, renderIntl } from '@/test/render'
import HomePage from './(home)/page'
import UnknownPage from './[...rest]/page'
import ErrorBoundary from './error'
import NotFound from './not-found'

const { loadSite, heroImage } = vi.hoisted(() => ({ loadSite: vi.fn(), heroImage: vi.fn() }))
vi.mock('@/features/website-config/load-site', () => ({ loadSite }))
vi.mock('@/features/website-config/hero-images', () => ({ heroImage }))
vi.mock('next/font/local', () => ({ default: () => ({ style: { fontFamily: 'stub' } }) }))
vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { states } = MESSAGES.vi

describe('trang chủ (vỏ FE-03)', () => {
  it('banner dùng tên và khẩu hiệu từ dữ liệu công bố, header trong suốt', async () => {
    loadSite.mockResolvedValue({
      kind: 'ready',
      site: { hotelName: 'Khách sạn A', tagline: 'Khẩu hiệu A', templateCode: 'modern-tropical' },
    })
    heroImage.mockReturnValue(undefined)
    const { container } = renderIntl(<>{await HomePage()}</>)
    expect(heroImage).toHaveBeenCalledWith('home')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Khách sạn A')
    expect(screen.getByText('Khẩu hiệu A')).toBeTruthy()
    expect(container.querySelector('section')?.getAttribute('data-header')).toBe('transparent')
  })

  it('tạm gián đoạn: trang không dựng nội dung (layout hiển thị thông báo)', async () => {
    loadSite.mockResolvedValue({ kind: 'unavailable' })
    await expect(HomePage()).resolves.toBeNull()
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
