// Giao diện quản lý đặt phòng (FE-08 M2, M3; T8-09, T8-11; AC-F8-01…10, 12). Dữ liệu dựng từ fixture canonical qua
// view model thật của website.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, screen, within } from '@testing-library/react'
import { act, createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captureLinkToken, discardLinkToken } from '@/features/manage-booking/client/link-token'
import { manageBooking } from '@/features/manage-booking/client/use-manage'
import type { ManageBookingView } from '@/features/manage-booking/model'
import { manageBookingView } from '@/features/manage-booking/view'
import type { ManageDetailResponse } from '@/lib/pms'
import { setLocation } from '@/test/navigation-mock'
import { BookingView } from '@/templates/modern-tropical/manage-booking/BookingView'
import { LookupView } from '@/templates/modern-tropical/manage-booking/LookupView'
import { installDialogStub, MESSAGES, renderIntl } from '@/test/render'

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
vi.mock('next/navigation', async () => ({
  ...(await import('@/test/navigation-mock')).navigationModule,
  useRouter: () => router,
}))
vi.mock('next/image', () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) =>
    createElement('img', { src, alt, className }),
}))

const messages = MESSAGES.vi.manageBooking
const contact = { phone: '+84 297 000 000', email: 'stay@example.com' }
const TOKEN = 'component-link-token-0000000000000000000000'

type Booking = ManageDetailResponse['booking']

const fixture = (name: string): ManageDetailResponse =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )

/** Đặt phòng từ fixture, đổi vài trường cho ca thử. `now`: trước mọi mốc của fixture. */
function booking(
  name = 'manage-detail.cancellable',
  change: (draft: Booking) => void = () => {},
  locale: 'vi' | 'en' = 'vi',
): ManageBookingView {
  const data = fixture(name)
  change(data.booking)
  return manageBookingView(data, locale, Date.parse('2026-08-01T00:00:00Z'))
}

const detail = (view: ManageBookingView, more: object = {}) => ({
  status: 'ok',
  viewId: 'view-a',
  expiresInSeconds: 1200,
  booking: view,
  cancelUnresolved: false,
  ...more,
})

/** Câu trả lời xếp theo cửa; cửa chi tiết lặp lại câu cuối. */
let answers: Record<string, unknown[]>
const fetched = vi.fn(async (path: string, init?: RequestInit) => {
  void init
  const action = path.split('/').pop()!
  const queue = answers[action] ?? []
  const next = queue.length > 1 || action !== 'detail' ? queue.shift() : queue[0]
  return Response.json(next ?? { status: 'unavailable' })
})
const callsTo = (action: string) =>
  fetched.mock.calls.filter(([path]) => path === `/api/manage-booking/${action}`)

const settle = () =>
  act(async () => {
    for (let turn = 0; turn < 5; turn += 1) await new Promise((done) => setTimeout(done, 0))
  })

async function showBooking(view: ManageBookingView, more: object = {}, locale: 'vi' | 'en' = 'vi') {
  answers.detail = [detail(view, more)]
  setLocation('/manage-booking/booking')
  const result = renderIntl(<BookingView hotelName="Khách sạn Thử" contact={contact} />, locale)
  await settle()
  return result
}

async function showLookup(locale: 'vi' | 'en' = 'vi') {
  setLocation('/manage-booking')
  const result = renderIntl(<LookupView hotelName="Khách sạn Thử" contact={contact} />, locale)
  await settle()
  return result
}

const button = (name: string) => screen.getByRole('button', { name })
const queryButton = (name: string) => screen.queryByRole('button', { name })
const title = (name: string) => screen.getByRole('heading', { name })
const text = () => document.body.textContent ?? ''
const press = async (name: string) => {
  fireEvent.click(button(name))
  await settle()
}
const dialog = () => document.querySelector('dialog')!

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  installDialogStub()
  answers = { detail: [{ status: 'none' }] }
  vi.stubGlobal('fetch', fetched)
  vi.stubGlobal('scrollTo', vi.fn())
  fetched.mockClear()
  router.replace.mockClear()
  discardLinkToken()
  manageBooking.reset()
})
afterEach(() => vi.unstubAllGlobals())

describe('tra cứu và "kiểm tra email" (S01, S02)', () => {
  const fill = (reference: string, email: string) => {
    fireEvent.change(screen.getByLabelText(new RegExp(messages.lookup.reference)), {
      target: { value: reference },
    })
    fireEvent.change(screen.getByLabelText(new RegExp(messages.lookup.email)), {
      target: { value: email },
    })
  }

  it('biểu mẫu hai ô, không trường khác; sai dạng thì báo trên ô, focus tóm tắt, không gửi', async () => {
    const { container } = await showLookup()
    expect(container.querySelectorAll('input')).toHaveLength(2)
    expect(container.querySelector('form')?.getAttribute('method')).toBe('post')
    fill('abc', 'sai')
    await press(messages.lookup.submit)
    expect(screen.getAllByText(messages.lookup.errors.reference.invalid)).toHaveLength(2)
    expect(document.activeElement?.getAttribute('role')).toBe('alert')
    expect(callsTo('lookup')).toHaveLength(0)
  })

  it('gửi đúng dạng: một lời gọi, màn trung tính không nhắc lại mã, email hay nói đã gửi', async () => {
    await showLookup()
    answers.lookup = [{ status: 'sent' }]
    fill('7k3m 9q2xda', 'khach@example.com')
    fireEvent.click(button(messages.lookup.submit))
    fireEvent.submit(document.querySelector('form')!)
    await settle()
    expect(callsTo('lookup')).toHaveLength(1)
    expect(JSON.parse(String(callsTo('lookup')[0]![1]?.body))).toEqual({
      reference: '7K3M9Q2XDA',
      email: 'khach@example.com',
    })
    expect(title(messages.sent.title)).toBe(document.activeElement)
    expect(text()).toContain(messages.sent.description)
    expect(text()).not.toMatch(/7K3M9Q2XDA|khach@example\.com|đã gửi|đã được gửi/i)
    expect(text()).not.toContain(messages.sent.emailLanguage)
    await press(messages.sent.back)
    expect(
      (screen.getByLabelText(new RegExp(messages.lookup.email)) as HTMLInputElement).value,
    ).toBe('')
  })

  it('trang ngôn ngữ khác báo email theo ngôn ngữ đã lưu của đặt phòng', async () => {
    await showLookup('en')
    const en = MESSAGES.en.manageBooking
    answers.lookup = [{ status: 'sent' }]
    fireEvent.change(screen.getByLabelText(new RegExp(en.lookup.reference)), {
      target: { value: '7K3M9Q2XDA' },
    })
    fireEvent.change(screen.getByLabelText(new RegExp(en.lookup.email)), {
      target: { value: 'guest@example.com' },
    })
    await press(en.lookup.submit)
    expect(text()).toContain(en.sent.emailLanguage)
  })

  it.each([
    [{ status: 'unavailable' }, messages.lookup.problems.unavailable],
    [{ status: 'unknown' }, messages.lookup.problems.unknown],
    [{ status: 'limited', retryAfterSeconds: 30 }, messages.lookup.problems.limited],
  ])('%o: ở lại biểu mẫu với thông báo', async (response, message) => {
    await showLookup()
    answers.lookup = [response]
    fill('7K3M9Q2XDA', 'khach@example.com')
    await press(messages.lookup.submit)
    expect(screen.getByRole('status').textContent ?? text()).toBeTruthy()
    expect(text()).toContain(message)
    expect(screen.queryByRole('heading', { name: messages.sent.title })).toBeNull()
  })

  it('còn phiên mở: chỉ hiện lối vào chi tiết, không dữ liệu đặt phòng', async () => {
    answers.detail = [detail(booking())]
    await showLookup()
    const link = screen.getByRole('link', { name: messages.lookup.resume })
    expect(link.getAttribute('href')).toBe('/manage-booking/booking')
    expect(text()).not.toMatch(/7K3M9Q2XDA(?!\.)|Nguyễn Văn A/)
  })
})

describe('mở liên kết (S03)', () => {
  const link = () =>
    captureLinkToken({
      location: { pathname: '/manage-booking', search: '', hash: `#token=${TOKEN}` },
      history: { replaceState: () => {} },
    } as unknown as Window)

  it('mở trang không dùng liên kết; chỉ nút xác nhận, một lời gọi, rồi sang chi tiết', async () => {
    link()
    await showLookup()
    expect(title(messages.link.title)).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
    expect(text()).not.toContain(TOKEN)
    answers.exchange = [{ status: 'ok' }]
    const confirm = button(messages.link.confirm)
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    await settle()
    expect(callsTo('exchange')).toHaveLength(1)
    expect(router.replace.mock.calls.map(([href]) => href)).toEqual(['/manage-booking/booking'])
  })

  it('liên kết không dùng được: một thông báo, xin liên kết mới đưa về biểu mẫu', async () => {
    link()
    await showLookup()
    answers.exchange = [{ status: 'link-invalid' }]
    await press(messages.link.confirm)
    expect(title(messages.states.invalid.title)).toBeTruthy()
    expect(queryButton(messages.link.confirm)).toBeNull()
    await press(messages.actions.newLink)
    expect(title(messages.lookup.title)).toBeTruthy()
  })

  it('gián đoạn: giữ liên kết, khách bấm thử lại; bỏ liên kết khi xin cái mới', async () => {
    link()
    await showLookup()
    answers.exchange = [{ status: 'unavailable' }, { status: 'unknown' }]
    await press(messages.link.confirm)
    expect(title(messages.states.unavailable.title)).toBeTruthy()
    await press(messages.actions.retry)
    expect(callsTo('exchange')).toHaveLength(2)
    expect(title(messages.states.unknown.title)).toBeTruthy()
  })
})

describe('chi tiết (S04–S07)', () => {
  it.each(['vi', 'en'] as const)(
    'đầu trang (%s): đường dẫn ba mục thay nút "Quay lại", giữ "Cập nhật", không đóng phiên',
    async (locale) => {
      const words = MESSAGES[locale].manageBooking
      const nav = MESSAGES[locale].shell.nav
      await showBooking(
        booking('manage-detail.cancellable', () => {}, locale),
        {},
        locale,
      )
      const trail = within(screen.getByRole('navigation', { name: MESSAGES[locale].ui.breadcrumb }))
      const prefix = locale === 'en' ? '/en' : ''
      expect(trail.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
        nav.home,
        nav.manageBooking,
        locale === 'en' ? 'Booking Details' : 'Thông tin đặt phòng',
      ])
      expect(trail.getAllByRole('link').map((item) => item.getAttribute('href'))).toEqual([
        prefix || '/',
        `${prefix}/manage-booking`,
      ])
      expect(screen.queryByRole('link', { name: /^(Quay lại|Back)$/ })).toBeNull()
      expect(button(words.actions.refresh)).toBeTruthy()
      expect(callsTo('close')).toHaveLength(0)
    },
  )

  it('đã xác nhận: đúng trường của PMS, không email, điện thoại khách, giá từng đêm hay hạn hủy', async () => {
    // PMS chưa có `booking.timeZone` (bản cũ): không hạn nào đi ra, như trước PMS-WEB-08.
    const view = booking('manage-detail.cancellable', (draft) => {
      draft.deposit = null
      delete draft.timeZone
    })
    const { container } = await showBooking(view)
    expect(screen.getByRole('heading', { level: 1, name: messages.detail.title })).toBeTruthy()
    expect(title(messages.status.confirmed.title)).toBeTruthy()
    for (const value of ['7K3M9Q2XDA', 'Nguyễn Văn A', 'Deluxe Double', view.total]) {
      expect(text()).toContain(value)
    }
    expect(button(messages.actions.cancel)).toBeTruthy()
    expect(button(messages.actions.close)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Sao chép/ }).length).toBeGreaterThan(0)
    expect(text()).not.toMatch(/2026-09-29|07:00|14:00|đêm đầu|giá phòng|đặt cọc|Tiền đặt cọc/i)
    expect(container.querySelector('img[src*="rooms"]')).toBeNull()
  })

  describe('hạn theo giờ khách sạn (PMS-WEB-08)', () => {
    const row = (label: string) =>
      screen.getByText(label, { selector: 'dt' }).closest('div')?.textContent ?? ''

    it('đã xác nhận, VI: hạn hủy miễn phí ghi rõ giờ khách sạn và múi giờ', async () => {
      await showBooking(
        booking('manage-detail.cancellable', (draft) => {
          draft.deposit = null
        }),
      )
      expect(row(messages.detail.freeCancellationUntil)).toContain(
        '14:00, Th 3, 29/09/2026 (giờ khách sạn, Asia/Ho_Chi_Minh (GMT+7))',
      )
      expect(text()).not.toContain('Asia/Singapore')
    })

    it('đã xác nhận, EN: nhãn và chú thích bằng tiếng Anh', async () => {
      const en = MESSAGES.en.manageBooking
      await showBooking(
        booking(
          'manage-detail.time-zone-other',
          (draft) => {
            draft.deposit = null
          },
          'en',
        ),
        {},
        'en',
      )
      expect(row(en.detail.freeCancellationUntil)).toContain(
        '14:00, Tue, 29 Sep 2026 (hotel time, Asia/Singapore (GMT+8))',
      )
      expect(text()).not.toContain('giờ khách sạn')
    })

    it('Request đang chờ: hạn xử lý; không có hạn hủy', async () => {
      await showBooking(booking('manage-detail.pending-approval'))
      expect(row(messages.detail.requestExpires)).toContain(
        '17:00, Th 4, 02/09/2026 (giờ khách sạn, Asia/Ho_Chi_Minh (GMT+7))',
      )
      expect(screen.queryByText(messages.detail.freeCancellationUntil)).toBeNull()
      expect(screen.queryByText(messages.detail.requestDecided)).toBeNull()
    })

    it('Request bị từ chối: lúc xử lý theo giờ khách sạn', async () => {
      await showBooking(booking('manage-detail.rejected'))
      expect(row(messages.detail.requestDecided)).toContain('22:30, Th 3, 01/09/2026')
      expect(screen.queryByText(messages.detail.requestExpires)).toBeNull()
    })

    it('múi giờ không nhận ra: không dòng hạn nào, trang vẫn đủ', async () => {
      await showBooking(
        booking('manage-detail.cancellable', (draft) => {
          draft.deposit = null
          draft.timeZone = 'Khong/Ton_Tai'
        }),
      )
      expect(screen.queryByText(messages.detail.freeCancellationUntil)).toBeNull()
      expect(text()).not.toMatch(/29\/09\/2026|14:00|giờ khách sạn/)
      expect(button(messages.actions.cancel)).toBeTruthy()
    })

    it('khối cọc giữ nguyên cách viết giờ, cạnh hạn hủy của đặt phòng', async () => {
      await showBooking(booking('manage-detail.deposit-awaiting'))
      expect(text()).toContain('Asia/Ho_Chi_Minh (GMT+7)')
      expect(row(messages.deposit.deadline)).toContain('(giờ khách sạn, Asia/Ho_Chi_Minh (GMT+7))')
    })
  })

  it('loại phòng không có dữ liệu công bố: ảnh thay thế, tên và số lượng, không sức chứa, diện tích hay liên kết', async () => {
    const view = booking('manage-detail.cancellable', (draft) => {
      draft.rooms = [{ roomTypeName: 'Deluxe Double', quantity: 2 }]
    })
    await showBooking(view)
    const item = screen.getByRole('heading', { level: 3, name: 'Deluxe Double' }).closest('li')!
    const room = within(item)
    expect(room.getByText('2 phòng')).toBeTruthy()
    expect(room.getByText(MESSAGES.vi.ui.imageUnavailable)).toBeTruthy()
    expect(room.queryByRole('link')).toBeNull()
    expect(item.querySelector('img')).toBeNull()
    expect(item.textContent).not.toMatch(/Tối đa|m²/)
  })

  it.each(['vi', 'en'] as const)(
    'nhiều loại phòng (%s): mỗi loại một ảnh, sức chứa, diện tích và liên kết riêng; thiếu thì ẩn đúng phần đó',
    async (locale) => {
      const view = booking('manage-detail.cancellable', () => {}, locale)
      view.rooms = [
        {
          name: 'Garden Suite',
          quantity: 1,
          slug: 'garden-suite',
          capacity: 3,
          area: 42,
          image: { src: '/media/room-types/garden-suite/a?v=1', alt: 'Suite' },
        },
        { name: 'Sea View', quantity: 2, slug: 'sea-view', capacity: 1 },
        { name: 'Phòng cũ', quantity: 1 },
      ]
      await showBooking(view, {}, locale)
      const words = MESSAGES[locale].manageBooking.detail
      const prefix = locale === 'en' ? '/en' : ''
      const item = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('li')!

      const suite = within(item('Garden Suite'))
      expect(suite.getByRole('img').getAttribute('src')).toBe(
        '/media/room-types/garden-suite/a?v=1',
      )
      expect(item('Garden Suite').textContent).toContain(
        locale === 'en' ? 'Up to 3 guests' : 'Tối đa 3 khách',
      )
      expect(item('Garden Suite').textContent).toContain('42 m²')
      expect(suite.getByRole('link', { name: words.viewRoom }).getAttribute('href')).toBe(
        `${prefix}/rooms/garden-suite`,
      )

      const sea = within(item('Sea View'))
      expect(sea.queryByRole('img')).toBeNull()
      expect(item('Sea View').textContent).toContain(locale === 'en' ? '2 rooms' : '2 phòng')
      expect(item('Sea View').textContent).not.toContain('m²')
      expect(sea.getByRole('link', { name: words.viewRoom }).getAttribute('href')).toBe(
        `${prefix}/rooms/sea-view`,
      )

      expect(within(item('Phòng cũ')).queryByRole('link')).toBeNull()
    },
  )

  it('chính sách đã chấp nhận mở theo nút, giữ bản tiếng Việt; trang tiếng Anh nói rõ', async () => {
    const en = MESSAGES.en.manageBooking
    await showBooking(
      booking('manage-detail.cancellable', () => {}, 'en'),
      {},
      'en',
    )
    const toggle = button(en.policy.show)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    const policy = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(policy.hidden).toBe(false)
    expect(policy.querySelector('[lang="vi"]')).not.toBeNull()
    expect(policy.parentElement!.textContent).toContain(MESSAGES.en.content.legalFallback)
  })

  it('không tự hủy được: không nút hủy, mời liên hệ', async () => {
    await showBooking(
      booking('manage-detail.cancellable', (draft) => {
        draft.cancellation.available = false
        draft.guestName = null
        draft.cancellation.policyText = null
      }),
    )
    expect(queryButton(messages.actions.cancel)).toBeNull()
    expect(text()).toContain(messages.policy.unavailable)
    expect(text()).toContain(messages.policy.none)
    expect(text()).not.toContain(messages.detail.guestName)
  })

  it('yêu cầu đang chờ: chưa xác nhận, chưa giữ phòng, không hủy hay rút kể cả khi cờ bật', async () => {
    await showBooking(
      booking('manage-detail.pending-approval', (draft) => {
        draft.cancellation.available = true
      }),
    )
    expect(title(messages.detail.requestTitle)).toBeTruthy()
    expect(title(messages.status['request-waiting'].title)).toBeTruthy()
    expect(text()).toContain(messages.detail.requestReference)
    expect(text()).toContain('7K3M9Q2XDA')
    expect(text()).toContain(messages.detail.total)
    expect(queryButton(messages.actions.cancel)).toBeNull()
    expect(text()).not.toMatch(/REQ-|ước tính|đã gửi|đã được gửi|2026-09-02/i)
  })

  it('yêu cầu quá hạn chưa chốt: nhãn vẫn là chờ xác nhận', async () => {
    const data = fixture('manage-detail.pending-approval')
    await showBooking(manageBookingView(data, 'vi', Date.parse('2027-01-01T00:00:00Z')))
    expect(title(messages.status['request-overdue'].title)).toBeTruthy()
    expect(text()).toContain(MESSAGES.vi.booking.status.PENDING_APPROVAL)
    expect(text()).not.toContain(MESSAGES.vi.booking.status.EXPIRED)
  })

  it.each([
    ['CANCELLED', 'cancelled', false],
    ['REJECTED', 'rejected', true],
    ['EXPIRED', 'expired', true],
    ['CHECKED_IN', 'checked-in', false],
    ['CHECKED_OUT', 'checked-out', false],
    ['NO_SHOW', 'no-show', false],
  ] as const)('%s: trạng thái đúng, không hủy, không chuyển khoản', async (status, key, rooms) => {
    await showBooking(
      booking('manage-detail.deposit-awaiting', (draft) => {
        draft.status = status
        // Cờ và khối cọc còn mở không đúng trạng thái cũng không mở hành động nào.
        draft.cancellation.available = true
      }),
    )
    expect(title(messages.status[key].title)).toBeTruthy()
    expect(text()).toContain(MESSAGES.vi.booking.status[status])
    expect(queryButton(messages.actions.cancel)).toBeNull()
    expect(text()).not.toMatch(/Vietcombank|0123456789|Thông tin chuyển khoản/)
    expect(text()).not.toContain(messages.policy.title)
    expect(Boolean(screen.queryByRole('link', { name: messages.actions.viewRooms }))).toBe(rooms)
    expect(button(messages.actions.close)).toBeTruthy()
  })
})

describe('đặt cọc (S05)', () => {
  const deposit = (change: (value: NonNullable<Booking['deposit']>) => void = () => {}) =>
    booking('manage-detail.deposit-awaiting', (draft) => change(draft.deposit!))

  it('chuyển sang đủ cọc ngay trên trang (PMS-SEPAY M6): trình đọc màn hình nghe một lần, focus không đổi', async () => {
    await showBooking(deposit())
    const live = screen.getByTestId('deposit-paid-live')
    expect(live.getAttribute('aria-live')).toBe('polite')
    expect(live.textContent).toBe('')
    const refresh = button(messages.actions.refresh)
    refresh.focus()
    answers.detail = [detail(deposit())]
    fireEvent.click(refresh)
    await settle()
    expect(screen.getByTestId('deposit-paid-live').textContent).toBe('')
    answers.detail = [detail(booking('manage-detail.deposit-paid'))]
    fireEvent.click(refresh)
    await settle()
    expect(screen.getByTestId('deposit-paid-live').textContent).toBe(
      `${messages.deposit.paid.title}. ${messages.deposit.paid.text}`,
    )
    expect(document.activeElement).toBe(button(messages.actions.refresh))
  })

  it('mở trang khi đã đủ cọc: không thông báo', async () => {
    await showBooking(booking('manage-detail.deposit-paid'))
    expect(screen.getByTestId('deposit-paid-live').textContent).toBe('')
  })

  it('chờ đặt cọc: số tiền, hạn kèm múi giờ và tài khoản của PMS', async () => {
    const view = deposit()
    await showBooking(view)
    expect(title(messages.deposit.title)).toBeTruthy()
    for (const value of ['Vietcombank', '0123456789', '7K3M9Q2XDA4B', 'Asia/Ho_Chi_Minh']) {
      expect(text()).toContain(value)
    }
    expect(screen.getByRole('button', { name: /Sao chép Số tài khoản/ })).toBeTruthy()
    expect(text()).toContain(messages.deposit.autoCancel)
    // Chỉ số PMS trả: không dòng "còn lại" tự trừ (3.300.000 − 990.000 hay − 0).
    expect(text()).not.toContain('2.310.000')
  })

  it('gia hạn: cảnh báo quá hạn, vẫn có tài khoản', async () => {
    await showBooking(
      deposit((value) => {
        value.state = 'GRACE'
      }),
    )
    expect(text()).toContain(messages.deposit.grace.text)
    expect(text()).toContain('0123456789')
  })

  it('chờ hủy: ẩn tài khoản và lời mời chuyển khoản', async () => {
    await showBooking(
      deposit((value) => {
        value.state = 'CANCEL_PENDING'
      }),
    )
    expect(text()).toContain(messages.deposit.cancelPending.text)
    expect(text()).not.toMatch(/Vietcombank|0123456789|7K3M9Q2XDA4B/)
    expect(text()).not.toContain(messages.deposit.autoCancel)
  })

  it('thiếu hướng dẫn và múi giờ không nhận ra: mời liên hệ, không viết giờ', async () => {
    await showBooking(
      deposit((value) => {
        value.instruction = null
        value.timeZone = 'Nowhere/Unknown'
      }),
    )
    expect(text()).toContain(messages.deposit.noTransfer)
    expect(text()).toContain(messages.deposit.noDeadline)
    expect(text()).not.toContain('2026-09-01')
  })

  describe('mã QR của PMS (PMS-WEB-03)', () => {
    const qrMessages = { vi: MESSAGES.vi.payment.vietQr, en: MESSAGES.en.payment.vietQr }
    const withQr = (payload: string, outstanding: string) =>
      booking('manage-detail.deposit-awaiting-qr', (draft) => {
        draft.deposit!.outstanding = outstanding
        draft.deposit!.instruction!.qr!.payload = payload
      })
    const qr = () => document.querySelector('svg[width="232"]')
    const label = (amount: string, locale: 'vi' | 'en' = 'vi') =>
      new RegExp(qrMessages[locale].imageLabel.replace('{amount}', amount.replace('.', '\\.')))

    it.each(['vi', 'en'] as const)(
      'có `qr`: hiện mã, số còn thiếu của PMS và đủ chuyển khoản bằng chữ (%s)',
      async (locale) => {
        await showBooking(
          booking('manage-detail.deposit-awaiting-qr', () => {}, locale),
          {},
          locale,
        )
        expect(qr()).not.toBeNull()
        expect(screen.getByRole('img', { name: /QR/ })).toBeTruthy()
        expect(screen.getByRole('button', { name: qrMessages[locale].save })).toBeTruthy()
        expect(text()).toContain(qrMessages[locale].manualFallback)
        // Chuyển khoản bằng chữ và nút sao chép vẫn nguyên.
        for (const value of ['Vietcombank', '0123456789', '7K3M9Q2XDA4B']) {
          expect(text()).toContain(value)
        }
        expect(
          screen.getAllByRole('button', { name: /Sao chép|Copy/ }).length,
        ).toBeGreaterThanOrEqual(2)
      },
    )

    it('bố cục ba cột: lưu ý về mã và tự hủy ở chân thẻ; không mã thì hai cột và không lưu ý về mã', async () => {
      await showBooking(withQr('SYNTHETIC-ONE', '990000'))
      const grid = document.querySelector('section .grid')!
      expect(grid.children).toHaveLength(3)
      expect(grid.textContent).not.toContain(qrMessages.vi.verifyHolder)
      expect(screen.getAllByText(qrMessages.vi.verifyHolder)).toHaveLength(1)
      expect(text()).toContain(messages.deposit.detailsTitle)
    })

    it('không mã: hai cột, vẫn có lưu ý tự hủy', async () => {
      await showBooking(booking('manage-detail.deposit-awaiting'))
      expect(document.querySelector('section .grid')!.children).toHaveLength(2)
      expect(screen.queryByText(qrMessages.vi.verifyHolder)).toBeNull()
      expect(text()).toContain(messages.deposit.autoCancel)
    })

    it('mã vẽ đúng số còn thiếu PMS trả, không tự tính', async () => {
      await showBooking(withQr('SYNTHETIC-ONE', '990000'))
      expect(screen.getByRole('img', { name: label('990.000') })).toBeTruthy()
    })

    it('không có `qr` (PMS cũ, cờ tắt, thiếu BIN): không mã, chuyển khoản bằng chữ như cũ', async () => {
      await showBooking(booking('manage-detail.deposit-awaiting'))
      expect(qr()).toBeNull()
      expect(screen.queryByRole('button', { name: qrMessages.vi.save })).toBeNull()
      expect(text()).toContain('0123456789')
    })

    it('"Cập nhật": một phần đã ghi nên mã mới theo số còn thiếu mới, mã chuyển khoản không đổi', async () => {
      await showBooking(withQr('SYNTHETIC-ONE', '990000'))
      const before = qr()?.querySelector('path')?.getAttribute('d')
      answers.detail = [detail(withQr('SYNTHETIC-TWO-DIFFERENT', '300000'))]
      fireEvent.click(button(messages.actions.refresh))
      await settle()
      expect(screen.getByRole('img', { name: label('300.000') })).toBeTruthy()
      expect(qr()?.querySelector('path')?.getAttribute('d')).not.toBe(before)
      expect(text()).toContain('7K3M9Q2XDA4B')
    })

    it('"Cập nhật" mà phản hồi không còn `qr` (đủ cọc, PMS tắt cờ): mã biến mất', async () => {
      await showBooking(withQr('SYNTHETIC-ONE', '990000'))
      expect(qr()).not.toBeNull()
      answers.detail = [detail(booking('manage-detail.deposit-awaiting'))]
      fireEvent.click(button(messages.actions.refresh))
      await settle()
      expect(qr()).toBeNull()
      answers.detail = [detail(booking('manage-detail.deposit-paid'))]
      fireEvent.click(button(messages.actions.refresh))
      await settle()
      expect(qr()).toBeNull()
      expect(text()).toContain(messages.deposit.paid.text)
    })

    it.each([
      ['không đọc được', { status: 'unavailable' }],
      ['bị giới hạn', { status: 'limited', retryAfterSeconds: 30 }],
    ])('"Cập nhật" %s: không còn mã cũ (cũng không còn dữ liệu cũ)', async (_name, failure) => {
      await showBooking(withQr('SYNTHETIC-ONE', '990000'))
      expect(qr()).not.toBeNull()
      answers.detail = [failure]
      fireEvent.click(button(messages.actions.refresh))
      await settle()
      expect(qr()).toBeNull()
      expect(screen.queryByRole('button', { name: qrMessages.vi.save })).toBeNull()
      expect(text()).not.toContain('0123456789')
    })

    it('chờ hủy, gia hạn hết: không mã dù PMS gửi nhầm', async () => {
      await showBooking(
        booking('manage-detail.deposit-awaiting-qr', (draft) => {
          draft.deposit!.state = 'CANCEL_PENDING'
        }),
      )
      expect(qr()).toBeNull()
    })
  })

  // Logo ngân hàng (PMS-WEB-03): theo `recipient.bankCode`; thiếu mã thì biểu tượng chung.
  describe('logo ngân hàng', () => {
    const logo = () => document.querySelector('[data-bank-logo]')?.getAttribute('data-bank-logo')
    const coded = (name: string, bankCode?: string, locale: 'vi' | 'en' = 'vi') =>
      booking(
        name,
        (draft) => {
          if (bankCode) Object.assign(draft.deposit!.instruction!.recipient, { bankCode })
        },
        locale,
      )

    it.each(['vi', 'en'] as const)(
      'có mã (%s): logo trước tên; mã QR, sao chép và lưu ảnh nguyên vẹn',
      async (locale) => {
        await showBooking(coded('manage-detail.deposit-awaiting-qr', 'VCB', locale), {}, locale)
        expect(logo()).toBe('VCB')
        expect(document.querySelectorAll('[data-bank-logo]')).toHaveLength(1)
        expect(text()).toContain('Vietcombank')
        expect(document.querySelector('svg[width="232"]')).not.toBeNull()
        expect(
          screen.getAllByRole('button', { name: /Sao chép|Copy/ }).length,
        ).toBeGreaterThanOrEqual(2)
      },
    )

    it('chuyển khoản bằng chữ, không mã QR: vẫn có logo khi có mã ngân hàng', async () => {
      await showBooking(coded('manage-detail.deposit-awaiting', 'VCB'))
      expect(logo()).toBe('VCB')
      expect(document.querySelector('svg[width="232"]')).toBeNull()
    })

    it.each([
      ['không có mã', undefined],
      ['mã không có logo', 'UNKNOWN'],
    ])('%s: biểu tượng chung, tên của PMS giữ nguyên', async (_name, code) => {
      await showBooking(coded('manage-detail.deposit-awaiting', code))
      expect(logo()).toBe('generic')
      expect(text()).toContain('Vietcombank')
    })

    it('đã nhận cọc: không có tài khoản nhận nên không có logo', async () => {
      await showBooking(booking('manage-detail.deposit-paid'))
      expect(logo()).toBeUndefined()
    })
  })

  describe('vị trí thẻ cọc', () => {
    // Lưới hai cột của trang (cột chính + cột phụ) nhận diện bằng lớp chia cột từ xl.
    const pageGrid = () => document.querySelector('div[class*="xl:grid-cols"]')!
    const depositSections = () =>
      screen
        .getAllByRole('heading', { name: messages.deposit.title })
        .map((heading) => heading.closest('section')!)

    it.each([
      ['chờ đặt cọc, có mã', () => booking('manage-detail.deposit-awaiting-qr')],
      ['chờ đặt cọc, không mã', () => booking('manage-detail.deposit-awaiting')],
      [
        'gia hạn',
        () =>
          booking('manage-detail.deposit-awaiting', (draft) => {
            draft.deposit!.state = 'GRACE'
          }),
      ],
    ])(
      '%s: đúng một thẻ, rộng hết bề ngang, đứng trước lưới chính cùng dải trạng thái',
      async (_name, make) => {
        await showBooking(make())
        const sections = depositSections()
        expect(sections).toHaveLength(1)
        const grid = pageGrid()
        expect(grid.contains(sections[0])).toBe(false)
        expect(
          sections[0].compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy()
        // Dải trạng thái đứng trên thẻ cọc, ngoài lưới; cột chính chỉ còn thông tin phòng.
        const status = screen.getByText(messages.status['deposit-awaiting'].title)
        expect(grid.contains(status)).toBe(false)
        expect(
          status.compareDocumentPosition(sections[0]) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy()
      },
    )

    it.each([
      ['đã nhận cọc', () => booking('manage-detail.deposit-paid')],
      [
        'chờ hủy',
        () =>
          booking('manage-detail.deposit-awaiting-qr', (draft) => {
            draft.deposit!.state = 'CANCEL_PENDING'
          }),
      ],
      ['hủy do thiếu cọc', () => booking('manage-detail.cancelled-deposit-timeout')],
    ])('%s: giữ vị trí cũ trong cột chính, đúng một thẻ', async (_name, make) => {
      await showBooking(make())
      const sections = depositSections()
      expect(sections).toHaveLength(1)
      expect(pageGrid().contains(sections[0])).toBe(true)
    })
  })

  it('đã nhận cọc: không tài khoản, không số còn lại', async () => {
    await showBooking(
      booking('manage-detail.deposit-paid', (draft) => {
        draft.cancellation.available = false
      }),
    )
    expect(text()).toContain(messages.deposit.paid.text)
    expect(text()).not.toContain(messages.deposit.outstanding)
    expect(text()).not.toContain(messages.deposit.transferTitle)
    expect(queryButton(messages.actions.cancel)).toBeNull()
  })

  it('hủy do thiếu cọc: lý do và hoàn tiền đúng PMS', async () => {
    const view = booking('manage-detail.cancelled-deposit-timeout')
    await showBooking(view)
    expect(text()).toContain(messages.status['cancelled-deposit-timeout'].text)
    const refund = view.deposit?.state === 'cancelled-timeout' ? view.deposit.refund : undefined
    expect(Boolean(refund)).toBe(/hoàn/i.test(text()))
  })

  it('không có khối cọc thì không nói gì về cọc', async () => {
    await showBooking(
      booking('manage-detail.cancellable', (draft) => {
        draft.deposit = null
        draft.cancellation.policyText = 'Hủy trước 24 giờ.'
      }),
    )
    expect(text()).not.toMatch(/đặt cọc|tiền cọc/i)
  })
})

describe('hủy (S08, S09, S10)', () => {
  const cancellable = () =>
    booking('manage-detail.cancellable', (draft) => {
      draft.deposit = null
    })
  const cancelled = () =>
    booking('manage-detail.cancelled', (draft) => {
      draft.deposit = null
    })

  async function confirm() {
    await press(messages.actions.cancel)
    expect(dialog().open).toBe(true)
    await act(async () => {
      fireEvent.click(within(dialog()).getByRole('button', { name: messages.cancel.confirm }))
    })
  }

  it('hộp xác nhận: đúng đặt phòng, cảnh báo, chính sách; focus ở "Quay lại"; không phí hay hoàn tiền', async () => {
    const view = cancellable()
    await showBooking(view)
    await press(messages.actions.cancel)
    const box = within(dialog())
    expect(document.activeElement).toBe(box.getByRole('button', { name: messages.cancel.back }))
    for (const value of ['7K3M9Q2XDA', 'Deluxe Double', view.total, view.stay.checkInText]) {
      expect(dialog().textContent).toContain(value)
    }
    expect(dialog().textContent).toContain(messages.cancel.transferWarning)
    expect(dialog().textContent).toContain(messages.cancel.irreversible)
    expect(dialog().textContent).toContain(view.cancellation.policy!.text)
    expect(dialog().textContent).not.toMatch(/phí hủy|hoàn tiền|07:00/i)
    await act(async () => {
      fireEvent.click(box.getByRole('button', { name: messages.cancel.back }))
    })
    expect(dialog().open).toBe(false)
    expect(callsTo('cancel')).toHaveLength(0)
  })

  it.each([
    ['vi', true],
    ['en', false],
  ] as const)(
    'hộp xác nhận trang tiếng Anh, chính sách là "%s": cảnh báo chỉ khi còn là bản gốc',
    async (textLocale, expected) => {
      await showBooking(
        booking(
          'manage-detail.cancellable',
          (draft) => {
            draft.cancellation.policyTextLocale = textLocale
          },
          'en',
        ),
        {},
        'en',
      )
      await press(MESSAGES.en.manageBooking.actions.cancel)
      expect(dialog().textContent?.includes(MESSAGES.en.content.legalFallback)).toBe(expected)
    },
  )

  it('xác nhận: bấm hai lần chỉ một lời gọi; chỉ báo thành công sau câu trả lời của PMS', async () => {
    await showBooking(cancellable())
    let release: (value: Response) => void = () => {}
    fetched.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve
        }),
    )
    await confirm()
    const sending = within(dialog()).getAllByRole('button')
    expect(sending.every((item) => (item as HTMLButtonElement).disabled)).toBe(true)
    for (const item of sending) fireEvent.click(item)
    expect(dialog().open).toBe(true)
    expect(text()).toContain(messages.cancel.busy)
    expect(
      screen.queryByRole('heading', { name: messages.status['cancel-success'].title }),
    ).toBeNull()
    answers.detail = [detail(cancelled())]
    await act(async () => {
      release(Response.json({ status: 'cancelled' }))
    })
    await settle()
    expect(callsTo('cancel')).toHaveLength(1)
    expect(JSON.parse(String(callsTo('cancel')[0]![1]?.body))).toEqual({
      viewId: 'view-a',
      confirm: true,
    })
    expect(dialog().open).toBe(false)
    expect(title(messages.status['cancel-success'].title)).toBeTruthy()
    expect(text()).toContain('7K3M9Q2XDA')
    expect(text()).toContain(MESSAGES.vi.booking.status.CANCELLED)
    expect(queryButton(messages.actions.cancel)).toBeNull()
    expect(screen.getByRole('link', { name: messages.actions.viewRooms })).toBeTruthy()
    expect(text()).not.toMatch(/hoàn tiền|đã được gửi|email đã/i)
  })

  it('hủy thành công mà không đọc lại được: vẫn thành công với mã, không dữ liệu khác', async () => {
    await showBooking(cancellable())
    answers.cancel = [{ status: 'cancelled' }]
    answers.detail = [{ status: 'unavailable' }]
    await confirm()
    await settle()
    expect(title(messages.outcome.success.title)).toBeTruthy()
    expect(text()).toContain('7K3M9Q2XDA')
    expect(text()).not.toMatch(/Nguyễn Văn A|Deluxe Double/)
  })

  it.each([
    ['not-available', messages.outcome.refused.notAvailable],
    ['not-cancellable', messages.outcome.refused.notAvailable],
    ['window-passed', messages.outcome.refused.windowPassed],
  ])('bị từ chối %s: không báo thành công', async (reason, message) => {
    await showBooking(cancellable())
    answers.cancel = [{ status: 'refused', reason }]
    answers.detail = [
      detail(
        booking('manage-detail.cancellable', (draft) => {
          draft.deposit = null
          draft.cancellation.available = false
        }),
      ),
    ]
    await confirm()
    await settle()
    expect(text()).toContain(message)
    expect(
      screen.queryByRole('heading', { name: messages.status['cancel-success'].title }),
    ).toBeNull()
    expect(queryButton(messages.actions.cancel)).toBeNull()
  })

  it('chưa rõ: kiểm tra lại hoặc khách gửi lại sau khi xác nhận; không tự gửi', async () => {
    await showBooking(cancellable())
    answers.cancel = [{ status: 'unknown' }]
    answers.detail = [
      detail(
        booking('manage-detail.cancellable', (draft) => {
          draft.deposit = null
          draft.cancellation.available = false
        }),
        { cancelUnresolved: true },
      ),
    ]
    await confirm()
    await settle()
    expect(title(messages.status.confirmed.title)).toBeTruthy()
    expect(text()).toContain(messages.outcome.unknown.title)
    expect(queryButton(messages.actions.cancel)).toBeNull()
    await press(messages.actions.check)
    expect(callsTo('cancel')).toHaveLength(1)
    // Gửi lại đi qua hộp xác nhận, dù PMS không còn báo "hủy được".
    await press(messages.actions.resend)
    expect(callsTo('cancel')).toHaveLength(1)
    answers.cancel = [{ status: 'cancelled' }]
    answers.detail = [detail(cancelled())]
    await act(async () => {
      fireEvent.click(within(dialog()).getByRole('button', { name: messages.cancel.confirm }))
    })
    await settle()
    expect(callsTo('cancel')).toHaveLength(2)
    expect(title(messages.status['cancel-success'].title)).toBeTruthy()
  })

  it('đang xử lý: chỉ cho kiểm tra lại', async () => {
    await showBooking(cancellable())
    answers.cancel = [{ status: 'pending' }]
    await confirm()
    await settle()
    expect(text()).toContain(messages.outcome.pending.title)
    expect(button(messages.actions.check)).toBeTruthy()
    expect(queryButton(messages.actions.resend)).toBeNull()
  })

  it('tab khác đổi phiên: không hủy gì, mời tải đặt phòng đang mở', async () => {
    await showBooking(cancellable())
    answers.cancel = [{ status: 'superseded' }]
    await confirm()
    await settle()
    expect(title(messages.states.superseded.title)).toBeTruthy()
    expect(text()).not.toContain('Nguyễn Văn A')
    expect(button(messages.actions.loadOpen)).toBeTruthy()
  })
})

describe('phiên (S10)', () => {
  it.each([
    [{ status: 'none' }, messages.states.unverified.title],
    [{ status: 'expired' }, messages.states.expired.title],
    [{ status: 'unavailable' }, messages.states.detailUnavailable.title],
    [{ status: 'limited', retryAfterSeconds: 9 }, messages.states.limited.title],
  ])('%o: không dữ liệu đặt phòng', async (response, heading) => {
    answers.detail = [response]
    setLocation('/manage-booking/booking')
    renderIntl(<BookingView hotelName="Khách sạn Thử" contact={contact} />)
    await settle()
    expect(title(heading)).toBeTruthy()
    expect(text()).not.toMatch(/7K3M9Q2XDA|Nguyễn Văn A/)
  })

  it('đóng phiên: xóa dữ liệu đang hiện', async () => {
    await showBooking(booking())
    answers.close = [{ status: 'closed' }]
    await press(messages.actions.close)
    expect(title(messages.states.closed.title)).toBeTruthy()
    expect(text()).not.toMatch(/7K3M9Q2XDA|Nguyễn Văn A|0123456789/)
  })
})
