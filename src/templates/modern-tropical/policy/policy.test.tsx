import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { POLICY_PATHS, type PolicyKind } from '@/features/content/policy'
import type { Text } from '@/features/content/view-model'
import { routing } from '@/i18n/routing'
import { MESSAGES, renderIntl } from '@/test/render'
import { POLICY_ITEMS } from '../navigation'
import { PolicyView } from './PolicyView'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { policies: text, contact, rooms, content, shell } = MESSAGES.vi
const CONTACT = { phone: '+84 90 000 0000', email: 'stay@example.com' }
const KINDS: PolicyKind[] = ['privacy', 'terms', 'cancellation']
const render = (kind: PolicyKind, body?: Text, contacts: typeof CONTACT | object = CONTACT) =>
  renderIntl(<PolicyView kind={kind} text={body} contact={contacts} />)
const bodyOf = (container: HTMLElement) =>
  [...container.querySelectorAll('div[class*="space-y-3"] > p')].map((p) => p.textContent)

describe('trang chính sách Modern Tropical (ADR 031)', () => {
  it('đường dẫn của feature khớp liên kết chân trang', () => {
    expect(POLICY_ITEMS.map((item) => [item.key, item.href])).toEqual(Object.entries(POLICY_PATHS))
  })

  it('không đặt cookie ngôn ngữ', () => {
    expect(routing.localeCookie).toBe(false)
    expect(routing.localeDetection).toBe(false)
  })

  it.each(KINDS)('%s: một H1, breadcrumb, không banner, liên kết hai trang còn lại', (kind) => {
    const { container } = render(kind, { text: 'Nội dung' })
    expect(screen.getAllByRole('heading').map((node) => [node.tagName, node.textContent])).toEqual([
      ['H1', text[kind].title],
    ])
    // Không banner: header của vỏ giữ nền kem.
    expect(container.querySelector('.mt-hero, [data-header]')).toBeNull()
    const others = within(screen.getByRole('navigation', { name: text.others }))
    expect(others.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
      KINDS.filter((item) => item !== kind).map((item) => POLICY_PATHS[item]),
    )
    expect(screen.getByRole('link', { name: rooms.contactHotel }).getAttribute('href')).toBe(
      '/contact',
    )
    // Liên kết trong bài không tạo thêm vùng chân trang.
    expect(container.querySelector('footer')).toBeNull()
  })

  it('dòng trống tách đoạn, xuống dòng đơn giữ trong đoạn, chuỗi dài được ngắt', () => {
    const long = 'a'.repeat(500)
    const { container } = render('terms', { text: `1. Mục\n- một\n- hai\n\n\n${long}` })
    expect(bodyOf(container)).toEqual(['1. Mục\n- một\n- hai', long])
    const body = container.querySelector('div[class*="space-y-3"]')
    expect(body?.classList.contains('break-words')).toBe(true)
    expect(body?.firstElementChild?.classList.contains('whitespace-pre-line')).toBe(true)
  })

  it('thẻ HTML, Markdown, URL và ký tự đặc biệt hiện thành chữ', () => {
    const source =
      '<script>alert(1)</script> <a href="javascript:x">bấm</a>\n**đậm** [liên kết](https://example.com)\nhttps://example.com & "ngoặc" © – 100%'
    const { container } = render('privacy', { text: source })
    expect(bodyOf(container)).toEqual([source])
    const body = container.querySelector('div[class*="space-y-3"]')
    expect(body?.querySelectorAll('*:not(p)')).toHaveLength(0)
    expect(container.querySelector('script')).toBeNull()
  })

  it('bản gốc vì thiếu bản dịch: thông báo trước văn bản, văn bản mang lang', () => {
    const { container } = render('privacy', { text: 'Bản gốc', lang: 'vi' })
    const notice = screen.getByText(content.legalFallback)
    const body = container.querySelector('div[lang="vi"]')
    expect(body?.textContent).toBe('Bản gốc')
    expect(notice.compareDocumentPosition(body as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('đúng ngôn ngữ: không thông báo, không lang', () => {
    const { container } = render('privacy', { text: 'Nội dung' })
    expect(screen.queryByText(content.legalFallback)).toBeNull()
    expect(container.querySelector('[lang]')).toBeNull()
  })

  it('ghi chú đặt phòng mới chỉ ở trang hủy có nội dung', () => {
    render('cancellation', { text: 'Hủy trước 24 giờ' })
    expect(screen.getByText(text.cancellation.bookingNote)).toBeTruthy()
  })

  it.each(['privacy', 'terms'] as const)('%s không có ghi chú đặt phòng', (kind) => {
    render(kind, { text: 'Nội dung' })
    expect(screen.queryByText(text.cancellation.bookingNote)).toBeNull()
  })

  it.each([
    ['privacy', text.empty.title],
    ['terms', text.empty.title],
    ['cancellation', rooms.detail.noPolicy],
  ] as const)(
    '%s chưa công bố: thông báo, gọi và email, không nội dung thay thế',
    (kind, title) => {
      const { container } = render(kind)
      expect(screen.getByText(title)).toBeTruthy()
      expect(screen.getByText(text.empty.description)).toBeTruthy()
      expect(screen.getByRole('link', { name: contact.direct.call }).getAttribute('href')).toBe(
        'tel:+84900000000',
      )
      expect(screen.getByRole('link', { name: contact.direct.email }).getAttribute('href')).toBe(
        'mailto:stay@example.com',
      )
      expect(bodyOf(container)).toEqual([])
      expect(screen.queryByText(text.cancellation.bookingNote)).toBeNull()
      expect(screen.queryByText(text.help)).toBeNull()
      expect(container.textContent).not.toMatch(/miễn phí/i)
      expect(
        screen.getByRole('link', { name: shell.footer[kind === 'terms' ? 'privacy' : 'terms'] }),
      ).toBeTruthy()
    },
  )

  it('chưa công bố và không có số hay email: liên kết trang Liên hệ', () => {
    render('terms', undefined, {})
    expect(screen.getByRole('link', { name: rooms.contactHotel }).getAttribute('href')).toBe(
      '/contact',
    )
  })
})
