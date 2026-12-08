// Dòng tự kiểm tra cọc (PMS-SEPAY D8, M6): chữ VI/EN theo trạng thái, nút kiểm tra, thời gian chờ sau `429`.
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WatchView } from '@/features/payment/client/deposit-watch'
import { renderIntl } from '@/test/render'
import { DepositWatchNotice } from './DepositWatchNotice'

const views: [string, WatchView][] = [
  ['checking', { state: 'checking' }],
  ['elsewhere', { state: 'elsewhere' }],
  ['stopped-ended', { state: 'stopped', reason: 'ended' }],
  ['stopped-failed', { state: 'stopped', reason: 'failed' }],
  ['stopped-unsupported', { state: 'stopped', reason: 'unsupported' }],
]

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('DepositWatchNotice', () => {
  it('tắt: không hiện gì', () => {
    const { container } = renderIntl(
      <DepositWatchNotice view={{ state: 'off' }} busy={false} onCheck={() => {}} />,
    )
    expect(container.innerHTML).toBe('')
  })

  it.each(views)('%s: một vùng trạng thái có nút kiểm tra (VI)', (state, view) => {
    const onCheck = vi.fn()
    renderIntl(<DepositWatchNotice view={view} busy={false} onCheck={onCheck} />)
    const region = screen.getByRole('status')
    expect(region.getAttribute('data-state')).toBe(state)
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    expect(onCheck).toHaveBeenCalledTimes(1)
  })

  it('đang kiểm tra: chữ gọn, không cảnh báo', () => {
    renderIntl(<DepositWatchNotice view={{ state: 'checking' }} busy={false} onCheck={() => {}} />)
    expect(screen.getByRole('status').textContent).toContain(
      'Đang tự động kiểm tra trạng thái thanh toán.',
    )
    expect(screen.getByRole('status').textContent).not.toContain('đừng chuyển lại')
  })

  it.each([
    ['ended', 'Đã dừng tự động kiểm tra trạng thái thanh toán.'],
    ['failed', 'không có nghĩa là thanh toán không thành công'],
  ] as const)('đã dừng (%s): không nói thất bại, nhắc không chuyển lại', (reason, text) => {
    renderIntl(
      <DepositWatchNotice view={{ state: 'stopped', reason }} busy={false} onCheck={() => {}} />,
    )
    const content = screen.getByRole('status').textContent ?? ''
    expect(content).toContain(text)
    expect(content).toContain('Nếu bạn đã chuyển khoản, đừng chuyển lại')
    expect(content).not.toMatch(/thất bại|đã thanh toán|đã nhận/i)
  })

  it('tiếng Anh', () => {
    renderIntl(
      <DepositWatchNotice
        view={{ state: 'stopped', reason: 'ended' }}
        busy={false}
        onCheck={() => {}}
      />,
      'en',
    )
    const content = screen.getByRole('status').textContent ?? ''
    expect(content).toContain('Automatic payment status checks have stopped.')
    expect(content).toContain('If you have already transferred, do not transfer again')
    expect(screen.getByRole('button', { name: 'Check status' })).toBeTruthy()
  })

  it('bị giới hạn: nút chờ đúng số giây Retry-After rồi bấm lại được', async () => {
    const retry = { monotonic: performance.now() + 3000, wall: Date.now() + 3000 }
    const onCheck = vi.fn()
    renderIntl(
      <DepositWatchNotice
        view={{ state: 'stopped', reason: 'limited', retry }}
        busy={false}
        onCheck={onCheck}
      />,
    )
    const button = screen.getByRole('button')
    expect(button.textContent).toBe('Thử lại sau 3 giây')
    expect((button as HTMLButtonElement).disabled).toBe(true)
    await vi.advanceTimersByTimeAsync(3000)
    expect(screen.getByRole('button', { name: 'Kiểm tra trạng thái' })).toBeTruthy()
  })

  it('đang kiểm tra theo yêu cầu của khách: nút báo bận', () => {
    renderIntl(<DepositWatchNotice view={{ state: 'checking' }} busy onCheck={() => {}} />)
    expect(screen.getByRole('button').getAttribute('aria-busy')).toBe('true')
  })
})
