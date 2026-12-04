// Thông báo cho trình đọc màn hình khi cọc chuyển sang đã đủ (PMS-SEPAY M6): chỉ một lần, chỉ khi chuyển ngay trên trang.
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { MESSAGES } from '@/test/render'
import { DepositPaidAnnouncement } from './DepositPaidAnnouncement'

function setup(locale: 'vi' | 'en', props: { awaiting: boolean; paid: boolean }) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Ho_Chi_Minh">
      {children}
    </NextIntlClientProvider>
  )
  const view = render(<DepositPaidAnnouncement {...props} />, { wrapper })
  const region = () => screen.getByTestId('deposit-paid-live')
  const update = (next: { awaiting: boolean; paid: boolean }) =>
    view.rerender(<DepositPaidAnnouncement {...next} />)
  return { region, update }
}

describe('DepositPaidAnnouncement', () => {
  it('vùng aria-live lịch sự có sẵn và trống khi cọc đang chờ; không giữ focus', () => {
    const { region } = setup('vi', { awaiting: true, paid: false })
    expect(region().getAttribute('aria-live')).toBe('polite')
    expect(region().getAttribute('aria-atomic')).toBe('true')
    expect(region().className).toContain('sr-only')
    expect(region().textContent).toBe('')
    expect(region().hasAttribute('tabindex')).toBe(false)
  })

  it('các lần tự kiểm tra vẫn chờ: không đọc gì', () => {
    const { region, update } = setup('vi', { awaiting: true, paid: false })
    update({ awaiting: true, paid: false })
    update({ awaiting: true, paid: false })
    expect(region().textContent).toBe('')
  })

  it('đang chờ chuyển sang đủ cọc: đọc một câu (VI), giữ nguyên ở các lần sau', () => {
    const { region, update } = setup('vi', { awaiting: true, paid: false })
    update({ awaiting: false, paid: true })
    expect(region().textContent).toBe('Đã đặt cọc. Khách sạn đã xác nhận nhận tiền cọc.')
    update({ awaiting: false, paid: true })
    expect(region().textContent).toBe('Đã đặt cọc. Khách sạn đã xác nhận nhận tiền cọc.')
  })

  it('EN', () => {
    const { region, update } = setup('en', { awaiting: true, paid: false })
    update({ awaiting: false, paid: true })
    expect(region().textContent).toBe('Deposit received. The hotel has confirmed your deposit.')
  })

  it('mở trang khi đã đủ cọc: không đọc', () => {
    const { region, update } = setup('vi', { awaiting: false, paid: true })
    update({ awaiting: false, paid: true })
    expect(region().textContent).toBe('')
  })

  it('đang chờ chuyển sang trạng thái khác (không phải đủ cọc): không đọc', () => {
    const { region, update } = setup('vi', { awaiting: true, paid: false })
    update({ awaiting: false, paid: false })
    expect(region().textContent).toBe('')
  })
})
