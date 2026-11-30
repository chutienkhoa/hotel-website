import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BookingClosedNotice } from '@/features/website-config/BookingClosedNotice'
import manageDetailSchema from '../../../docs/development/contracts/public-api-v1/schemas/manage-detail-response.schema.json'
import { MESSAGES, renderIntl } from '@/test/render'
import { BOOKING_STATUS_TONE, BookingStatusBadge } from './BookingStatusBadge'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const CONTRACT_STATUSES: string[] = manageDetailSchema.properties.booking.properties.status.enum

describe('nhãn trạng thái đặt phòng (K-11, DV-13)', () => {
  it('đủ đúng các trạng thái của hợp đồng canonical, có chữ ở cả hai ngôn ngữ', () => {
    expect(CONTRACT_STATUSES).toHaveLength(8)
    for (const list of [
      Object.keys(BOOKING_STATUS_TONE),
      Object.keys(MESSAGES.vi.booking.status),
      Object.keys(MESSAGES.en.booking.status),
    ]) {
      expect(list.sort()).toEqual([...CONTRACT_STATUSES].sort())
    }
  })

  it('hủy dùng màu xám; chờ, xác nhận, từ chối theo mockup', () => {
    expect(BOOKING_STATUS_TONE).toMatchObject({
      CANCELLED: 'neutral',
      PENDING_APPROVAL: 'warning',
      CONFIRMED: 'success',
      REJECTED: 'error',
    })
  })

  it('hiển thị chữ trạng thái, không hiển thị mã nội bộ', () => {
    const { container } = renderIntl(<BookingStatusBadge status="PENDING_APPROVAL" />)
    expect(container.textContent).toBe(MESSAGES.vi.booking.status.PENDING_APPROVAL)
  })
})

describe('đặt trực tuyến tạm đóng (K-18, U-6)', () => {
  it('liên hệ ngoài giữ nguyên liên kết tel:', () => {
    renderIntl(
      <BookingClosedNotice
        action={{ kind: 'contact', href: 'tel:+842838000000', external: true }}
      />,
    )
    expect(screen.getByText(MESSAGES.vi.states.bookingClosed.title)).toBeTruthy()
    expect(
      screen.getByRole('link', { name: MESSAGES.vi.shell.cta.contactToBook }).getAttribute('href'),
    ).toBe('tel:+842838000000')
  })

  it('không có liên hệ ⇒ trang liên hệ theo đúng ngôn ngữ', () => {
    renderIntl(
      <BookingClosedNotice action={{ kind: 'contact', href: '/contact', external: false }} />,
      'en',
    )
    expect(
      screen.getByRole('link', { name: MESSAGES.en.shell.cta.contactToBook }).getAttribute('href'),
    ).toBe('/en/contact')
  })
})
