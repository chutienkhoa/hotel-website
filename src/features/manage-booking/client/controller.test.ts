// Bộ điều khiển giao diện quản lý đặt phòng (FE-08 M2, M3; T8-09, T8-12; AC-F8-02…05, 09, 10).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  CancelResponse,
  CloseResponse,
  DetailResponse,
  ExchangeResponse,
  LookupResponse,
  ManageBookingView,
  ManageStatus,
} from '../model'
import {
  awaitingDeposit,
  createManageController,
  depositWatchKey,
  type ManageController,
} from './controller'
import type { LinkResult } from './link-token'

const view = (status: ManageStatus = 'CONFIRMED', available = true): ManageBookingView => ({
  reference: '7K3M9Q2XDA',
  status,
  presentation: status === 'CANCELLED' ? 'cancelled' : 'confirmed',
  stay: {
    checkIn: '2027-03-05',
    checkOut: '2027-03-06',
    checkInText: 'Th 6, 05/03/2027',
    checkOutText: 'Th 7, 06/03/2027',
    nights: 1,
    adults: 2,
    children: 0,
  },
  rooms: [{ name: 'Phòng đôi', quantity: 1 }],
  total: '1.200.000 ₫',
  cancellation: { available },
  fromRequest: false,
})

const shown = (
  viewId = 'view-a',
  booking = view(),
  more: Partial<Extract<DetailResponse, { status: 'ok' }>> = {},
): DetailResponse => ({
  status: 'ok',
  viewId,
  expiresInSeconds: 1200,
  booking,
  cancelUnresolved: false,
  ...more,
})

/** Mỗi hàm trả câu trả lời xếp sẵn; hết thì lỗi để lộ lời gọi thừa. */
function fakeApi() {
  const queue = <T>(name: string) => {
    const answers: (T | Promise<T>)[] = []
    const fn = vi.fn<(...args: unknown[]) => Promise<T>>()
    fn.mockImplementation(async () => {
      const next = answers.shift()
      if (next === undefined) throw new Error(`Lời gọi ${name} ngoài dự kiến`)
      return next
    })
    return Object.assign(fn, { answers })
  }
  return {
    requestLink: queue<LookupResponse>('lookup'),
    readBooking: queue<DetailResponse>('detail'),
    cancelBooking: queue<CancelResponse>('cancel'),
    closeSession: queue<CloseResponse>('close'),
    openLink: queue<LinkResult>('exchange'),
  }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

let api: ReturnType<typeof fakeApi>
let controller: ManageController

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  api = fakeApi()
  controller = createManageController({ api })
})

afterEach(() => {
  vi.useRealTimers()
})

/** Trang chi tiết đang mở với một đặt phòng. */
async function opened(response: DetailResponse = shown()) {
  api.readBooking.answers.push(response)
  await controller.load('vi')
}

describe('tra cứu', () => {
  const fill = (reference = ' 7k3m 9q2xda ', email = ' khach@example.com ') => {
    controller.setDraft('reference', reference)
    controller.setDraft('email', email)
  }

  it('sai dạng: lỗi trên ô, không gọi website', async () => {
    fill('abc', 'sai')
    await controller.submitLookup()
    expect(controller.get().lookup.errors).toEqual({ reference: 'invalid', email: 'invalid' })
    expect(api.requestLink).not.toHaveBeenCalled()
  })

  it('đúng dạng: gửi mã chữ hoa, một lần dù bấm hai lần; xong thì bỏ mã và email khỏi bộ nhớ', async () => {
    fill()
    const wait = deferred<LookupResponse>()
    api.requestLink.answers.push(wait.promise)
    const first = controller.submitLookup()
    await controller.submitLookup()
    expect(api.requestLink).toHaveBeenCalledTimes(1)
    expect(api.requestLink).toHaveBeenCalledWith({
      reference: '7K3M9Q2XDA',
      email: 'khach@example.com',
    })
    wait.resolve({ status: 'sent' })
    await first
    expect(controller.get().lookup).toMatchObject({
      phase: 'sent',
      draft: { reference: '', email: '' },
    })
  })

  it('bị giới hạn: chờ hết giờ mới gửi được, không tự gửi', async () => {
    fill()
    api.requestLink.answers.push({ status: 'limited', retryAfterSeconds: 30 })
    await controller.submitLookup()
    await controller.submitLookup()
    await vi.advanceTimersByTimeAsync(31_000)
    expect(api.requestLink).toHaveBeenCalledTimes(1)
    api.requestLink.answers.push({ status: 'sent' })
    await controller.submitLookup()
    expect(controller.get().lookup.phase).toBe('sent')
  })

  it.each([
    [{ status: 'unavailable' } as const, 'unavailable'],
    [{ status: 'unknown' } as const, 'unknown'],
    [{ status: 'invalid', fields: {} } as const, 'unavailable'],
  ])('%o ⇒ ở lại biểu mẫu, giữ dữ liệu đã nhập', async (response, kind) => {
    fill()
    api.requestLink.answers.push(response)
    await controller.submitLookup()
    expect(controller.get().lookup).toMatchObject({
      phase: 'form',
      problem: { kind },
      draft: { reference: '7K3M9Q2XDA', email: 'khach@example.com' },
    })
  })

  it('đổi ngôn ngữ (đóng và mở trang trong cùng một lượt) giữ màn đã gửi; rời trang thì bỏ', async () => {
    fill()
    api.requestLink.answers.push({ status: 'sent' })
    const leave = controller.mount('lookup')
    await controller.submitLookup()
    leave()
    const leaveAgain = controller.mount('lookup')
    await Promise.resolve()
    expect(controller.get().lookup.phase).toBe('sent')
    leaveAgain()
    await Promise.resolve()
    expect(controller.get().lookup.phase).toBe('form')
  })
})

describe('mở liên kết', () => {
  it('chỉ chạy khi được gọi; bấm lặp chỉ một lần; thành công thì phiên mới sạch', async () => {
    expect(api.openLink).not.toHaveBeenCalled()
    const wait = deferred<ExchangeResponse>()
    api.openLink.answers.push(wait.promise)
    const first = controller.confirmLink()
    await controller.confirmLink()
    expect(api.openLink).toHaveBeenCalledTimes(1)
    expect(controller.get().link.phase).toBe('opening')
    wait.resolve({ status: 'ok' })
    await first
    expect(controller.get().link.phase).toBe('opened')
    // Trang chi tiết mở thì lần mở liên kết xong.
    controller.mount('booking')
    expect(controller.get().link.phase).toBe('idle')
  })

  it.each([
    ['link-invalid', 'invalid'],
    ['unknown', 'unknown'],
    ['unavailable', 'unavailable'],
    ['no-token', 'idle'],
  ] as const)('%s ⇒ %s, không tự gọi lại', async (status, phase) => {
    api.openLink.answers.push({ status })
    await controller.confirmLink()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(controller.get().link.phase).toBe(phase)
    expect(api.openLink).toHaveBeenCalledTimes(1)
  })

  it('bị giới hạn: hết giờ mới bấm lại được', async () => {
    api.openLink.answers.push({ status: 'limited', retryAfterSeconds: 10 })
    await controller.confirmLink()
    await controller.confirmLink()
    expect(api.openLink).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(11_000)
    api.openLink.answers.push({ status: 'ok' })
    await controller.confirmLink()
    expect(controller.get().link.phase).toBe('opened')
  })
})

describe('chi tiết và phiên', () => {
  it.each([
    [{ status: 'none' } as const, 'none'],
    [{ status: 'expired' } as const, 'expired'],
    [{ status: 'unavailable' } as const, 'unavailable'],
    [{ status: 'limited', retryAfterSeconds: 5 } as const, 'limited'],
  ])('%o: không còn dữ liệu đặt phòng', async (response, phase) => {
    await opened()
    await opened(response)
    expect(controller.get().session.phase).toBe(phase)
    expect(controller.get().session.booking).toBeUndefined()
  })

  it('bị giới hạn: chưa hết giờ thì không đọc lại', async () => {
    await opened({ status: 'limited', retryAfterSeconds: 5 })
    await controller.load('vi')
    expect(api.readBooking).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(6000)
    await opened()
    expect(controller.get().session.phase).toBe('ready')
  })

  it('hết hạn phiên: bỏ dữ liệu đang hiện mà không gọi thêm', async () => {
    await opened(shown('view-a', view(), { expiresInSeconds: 60 }))
    await vi.advanceTimersByTimeAsync(59_000)
    expect(controller.get().session.booking).toBeDefined()
    await vi.advanceTimersByTimeAsync(2000)
    expect(controller.get().session).toEqual(expect.objectContaining({ phase: 'expired' }))
    expect(controller.get().session.booking).toBeUndefined()
    expect(controller.get().session.reference).toBeUndefined()
    expect(api.readBooking).toHaveBeenCalledTimes(1)
  })

  it('câu trả lời cũ đến muộn bị bỏ', async () => {
    const slow = deferred<DetailResponse>()
    api.readBooking.answers.push(slow.promise)
    const first = controller.load('vi')
    await opened(shown('view-b'))
    slow.resolve(shown('view-a'))
    await first
    expect(controller.get().session.viewId).toBe('view-b')
  })

  it('đọc lại thấy phiên khác: báo đã đổi đặt phòng', async () => {
    await opened()
    await opened(shown('view-b'))
    expect(controller.get().session).toMatchObject({ viewId: 'view-b', switched: true })
  })

  it('rời trang chi tiết: dữ liệu đặt phòng không ở lại bộ nhớ', async () => {
    const leave = controller.mount('booking')
    await opened()
    leave()
    await Promise.resolve()
    expect(controller.get().session.booking).toBeUndefined()
    expect(controller.get().session.phase).toBe('idle')
  })

  it('rời trang giữa lúc đang hủy: có câu trả lời thì bỏ dữ liệu, vẫn nhớ lần chưa rõ', async () => {
    const leave = controller.mount('booking')
    await opened()
    const wait = deferred<CancelResponse>()
    api.cancelBooking.answers.push(wait.promise)
    const sending = controller.cancel('vi')
    leave()
    await Promise.resolve()
    api.readBooking.answers.push(shown())
    wait.resolve({ status: 'unknown' })
    await sending
    expect(controller.get().session.booking).toBeUndefined()
    expect(controller.get().cancel).toEqual({ sending: false, open: 'unknown' })
  })

  it('hiện lại từ bộ nhớ trình duyệt: bỏ dữ liệu cũ rồi đọc lại', async () => {
    await opened()
    const wait = deferred<DetailResponse>()
    api.readBooking.answers.push(wait.promise)
    const restoring = controller.restore('vi')
    expect(controller.get().session.booking).toBeUndefined()
    wait.resolve({ status: 'none' })
    await restoring
    expect(controller.get().session.phase).toBe('none')
  })

  it('đóng phiên: chỉ báo đã đóng khi website xác nhận; dữ liệu bị bỏ', async () => {
    await opened()
    api.closeSession.answers.push({ status: 'unavailable' })
    await controller.close()
    expect(controller.get().session).toMatchObject({ phase: 'ready', closeFailed: true })
    api.closeSession.answers.push({ status: 'closed' })
    await controller.close()
    expect(controller.get().session).toMatchObject({ phase: 'closed' })
    expect(controller.get().session.booking).toBeUndefined()
    expect(controller.get().session.viewId).toBeUndefined()
  })
})

// PMS-WEB-03: mã QR chỉ sống trong đúng câu trả lời hiện tại. BR8-08 đã bắt buộc bỏ dữ liệu cũ khi không đọc được.
describe('mã QR trong chi tiết (PMS-WEB-03)', () => {
  const withQr = (payload: string | undefined, outstanding = '990.000 ₫'): ManageBookingView => ({
    ...view(),
    presentation: 'deposit-awaiting',
    deposit: {
      state: 'awaiting',
      total: '3.300.000 ₫',
      required: '990.000 ₫',
      received: '0 ₫',
      outstanding,
      transfer: {
        reference: '7K3M9Q2XDA4B',
        bankName: 'Vietcombank',
        accountNumber: '0123456789',
        accountHolder: 'Sunset House Co., Ltd',
        ...(payload ? { qrPayload: payload } : {}),
      },
    },
  })
  const qrOf = () => {
    const { deposit } = controller.get().session.booking ?? {}
    return deposit && 'transfer' in deposit ? deposit.transfer?.qrPayload : undefined
  }

  it('đọc lại: mã đổi theo số còn thiếu mới; đọc lại không có mã: mã biến mất', async () => {
    await opened(shown('view-a', withQr('SYNTHETIC-A')))
    expect(qrOf()).toBe('SYNTHETIC-A')
    await opened(shown('view-a', withQr('SYNTHETIC-B', '300.000 ₫')))
    expect(qrOf()).toBe('SYNTHETIC-B')
    await opened(shown('view-a', withQr(undefined)))
    expect(qrOf()).toBeUndefined()
    expect(controller.get().session.booking?.deposit).toMatchObject({ state: 'awaiting' })
  })

  it.each([
    ['không đọc được', { status: 'unavailable' } as const],
    ['quá giới hạn', { status: 'limited', retryAfterSeconds: 5 } as const],
    ['phiên hết hạn', { status: 'expired' } as const],
    ['không còn phiên', { status: 'none' } as const],
  ])('đọc lại %s: bỏ cả đặt phòng, không còn mã cũ', async (_, failure) => {
    await opened(shown('view-a', withQr('SYNTHETIC-A')))
    expect(qrOf()).toBe('SYNTHETIC-A')
    await opened(failure)
    expect(controller.get().session.booking).toBeUndefined()
    expect(JSON.stringify(controller.get())).not.toContain('SYNTHETIC-A')
  })

  it('rời trang chi tiết: mã không ở lại bộ nhớ', async () => {
    const leave = controller.mount('booking')
    await opened(shown('view-a', withQr('SYNTHETIC-A')))
    leave()
    await Promise.resolve()
    expect(JSON.stringify(controller.get())).not.toContain('SYNTHETIC-A')
  })
})

describe('hủy', () => {
  const cancelled = shown('view-a', view('CANCELLED', false))

  it('bấm lặp: một lời gọi, kèm đúng phiên đang xem; đang gửi thì không đóng phiên hay cập nhật', async () => {
    await opened()
    const wait = deferred<CancelResponse>()
    api.cancelBooking.answers.push(wait.promise)
    const first = controller.cancel('vi')
    await controller.cancel('vi')
    await controller.close()
    await controller.load('vi')
    expect(api.cancelBooking).toHaveBeenCalledTimes(1)
    expect(api.cancelBooking).toHaveBeenCalledWith({ viewId: 'view-a', confirm: true })
    expect(api.closeSession).not.toHaveBeenCalled()
    expect(api.readBooking).toHaveBeenCalledTimes(1)
    api.readBooking.answers.push(cancelled)
    wait.resolve({ status: 'cancelled' })
    await first
    expect(controller.get().cancel).toEqual({ sending: false, result: { kind: 'cancelled' } })
    expect(controller.get().session.booking?.status).toBe('CANCELLED')
  })

  it('đã hủy thì không gửi lần nữa', async () => {
    await opened()
    api.cancelBooking.answers.push({ status: 'cancelled' })
    api.readBooking.answers.push(cancelled)
    await controller.cancel('vi')
    await controller.cancel('vi')
    expect(api.cancelBooking).toHaveBeenCalledTimes(1)
  })

  it.each([
    [{ status: 'unavailable' } as const, 'unavailable'],
    [{ status: 'expired' } as const, 'expired'],
  ])('hủy thành công mà đọc lại %o: vẫn báo thành công', async (response, phase) => {
    await opened()
    api.cancelBooking.answers.push({ status: 'cancelled' })
    api.readBooking.answers.push(response)
    await controller.cancel('vi')
    expect(controller.get().cancel.result).toEqual({ kind: 'cancelled' })
    expect(controller.get().session.phase).toBe(phase)
    expect(controller.get().session.booking).toBeUndefined()
    // Mã đang hiển thị chỉ giữ khi phiên còn.
    expect(controller.get().session.reference).toBe(phase === 'expired' ? undefined : '7K3M9Q2XDA')
  })

  it('bị từ chối: không báo thành công, đọc lại chi tiết', async () => {
    await opened()
    api.cancelBooking.answers.push({ status: 'refused', reason: 'window-passed' })
    api.readBooking.answers.push(shown('view-a', view('CONFIRMED', false)))
    await controller.cancel('vi')
    expect(controller.get().cancel).toEqual({
      sending: false,
      result: { kind: 'refused', reason: 'window-passed' },
    })
    expect(api.readBooking).toHaveBeenCalledTimes(2)
  })

  it.each(['unknown', 'pending'] as const)(
    '%s: chưa rõ cho tới khi PMS cho biết; không tự gửi lại; khách gửi lại được',
    async (status) => {
      await opened()
      api.cancelBooking.answers.push({ status })
      // Phản hồi có thể đã mất trước khi cookie kịp ghi: server chưa nói "chưa rõ" thì trang vẫn giữ.
      api.readBooking.answers.push(shown())
      await controller.cancel('vi')
      await vi.advanceTimersByTimeAsync(120_000)
      expect(controller.get().cancel).toEqual({ sending: false, open: status })
      expect(api.cancelBooking).toHaveBeenCalledTimes(1)
      await opened()
      expect(controller.get().cancel.open).toBe(status)
      api.cancelBooking.answers.push({ status: 'cancelled' })
      api.readBooking.answers.push(cancelled)
      await controller.cancel('vi')
      expect(api.cancelBooking).toHaveBeenLastCalledWith({ viewId: 'view-a', confirm: true })
      expect(controller.get().cancel).toEqual({ sending: false, result: { kind: 'cancelled' } })
    },
  )

  it('chưa rõ rồi PMS trả đã hủy: hết chưa rõ, không tự nhận là lần hủy này thành công', async () => {
    await opened()
    api.cancelBooking.answers.push({ status: 'unknown' })
    api.readBooking.answers.push(cancelled)
    await controller.cancel('vi')
    expect(controller.get().cancel).toEqual({ sending: false })
  })

  it('tải lại trang: cửa chi tiết nói còn chưa rõ thì trang hiện lại trạng thái đó', async () => {
    await opened(shown('view-a', view('CONFIRMED', false), { cancelUnresolved: true }))
    expect(controller.get().cancel.open).toBe('unknown')
  })

  it.each([
    [{ status: 'limited', retryAfterSeconds: 20 } as const, 'limited'],
    [{ status: 'unavailable' } as const, 'unavailable'],
  ])('gửi lại mà %o: vẫn còn chưa rõ', async (response, kind) => {
    await opened(shown('view-a', view(), { cancelUnresolved: true }))
    api.cancelBooking.answers.push(response)
    await controller.cancel('vi')
    expect(controller.get().cancel).toMatchObject({ open: 'unknown', result: { kind } })
  })

  it('rời trang khi còn chưa rõ rồi quay lại cùng phiên: vẫn chưa rõ', async () => {
    const leave = controller.mount('booking')
    await opened()
    api.cancelBooking.answers.push({ status: 'unknown' })
    api.readBooking.answers.push(shown())
    await controller.cancel('vi')
    leave()
    await Promise.resolve()
    await opened()
    expect(controller.get().cancel.open).toBe('unknown')
  })

  it('phiên mới (liên kết mới) không thừa hưởng lần hủy chưa rõ của phiên cũ', async () => {
    await opened()
    api.cancelBooking.answers.push({ status: 'unknown' })
    api.readBooking.answers.push(shown())
    await controller.cancel('vi')
    api.openLink.answers.push({ status: 'ok' })
    await controller.confirmLink()
    expect(controller.get().cancel).toEqual({ sending: false })
    // Chưa đọc phiên mới thì không có gì để gửi: không lời gọi hủy nào bằng phiên cũ.
    await controller.cancel('vi')
    await opened(shown('view-b'))
    expect(controller.get().cancel).toEqual({ sending: false })
    expect(api.cancelBooking).toHaveBeenCalledTimes(1)
  })

  it('tab khác đổi phiên: đọc lại thấy phiên khác thì bỏ trạng thái chưa rõ', async () => {
    await opened(shown('view-a', view(), { cancelUnresolved: true }))
    await opened(shown('view-b'))
    expect(controller.get().cancel).toEqual({ sending: false })
  })

  it('câu trả lời của lần hủy cũ đến sau khi đã mở phiên khác: bỏ qua', async () => {
    await opened()
    const wait = deferred<CancelResponse>()
    api.cancelBooking.answers.push(wait.promise)
    const first = controller.cancel('vi')
    api.openLink.answers.push({ status: 'ok' })
    await controller.confirmLink()
    wait.resolve({ status: 'unknown' })
    await first
    expect(controller.get().cancel).toEqual({ sending: false })
    expect(api.readBooking).toHaveBeenCalledTimes(1)
  })

  it('superseded: bỏ đặt phòng đang hiện; tải đặt phòng đang mở thì không báo đã hủy', async () => {
    await opened()
    api.cancelBooking.answers.push({ status: 'superseded' })
    await controller.cancel('vi')
    expect(controller.get().cancel.result).toEqual({ kind: 'superseded' })
    expect(controller.get().session.booking).toBeUndefined()
    await opened(shown('view-b'))
    expect(controller.get().cancel).toEqual({ sending: false })
    expect(controller.get().session).toMatchObject({ viewId: 'view-b', switched: false })
  })

  it('phiên hết hạn trong lúc đang gửi: chờ câu trả lời rồi mới bỏ dữ liệu', async () => {
    await opened(shown('view-a', view(), { expiresInSeconds: 5 }))
    const wait = deferred<CancelResponse>()
    api.cancelBooking.answers.push(wait.promise)
    const sending = controller.cancel('vi')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(controller.get().session.booking).toBeDefined()
    wait.resolve({ status: 'unavailable' })
    await sending
    expect(controller.get().session.phase).toBe('expired')
    expect(controller.get().session.booking).toBeUndefined()
  })

  it('đổi ngôn ngữ trong lúc đang gửi: lần đọc sau đó theo ngôn ngữ mới', async () => {
    await opened()
    const wait = deferred<CancelResponse>()
    api.cancelBooking.answers.push(wait.promise)
    const sending = controller.cancel('vi')
    await controller.load('en')
    api.readBooking.answers.push(cancelled)
    wait.resolve({ status: 'cancelled' })
    await sending
    expect(api.readBooking).toHaveBeenLastCalledWith({ locale: 'en' })
  })

  it('server không bao giờ ghi vào bộ nhớ này', async () => {
    const server = createManageController({ api, writable: () => false })
    server.setDraft('email', 'khach@example.com')
    api.readBooking.answers.push(shown())
    await server.load('vi')
    expect(server.get().lookup.draft.email).toBe('')
    expect(server.get().session.booking).toBeUndefined()
  })
})

// PMS-SEPAY D8, M6: lần TỰ kiểm tra cọc của Quản lý đặt phòng. Cùng lời đọc chi tiết, không gia hạn phiên.
describe('tự kiểm tra cọc (PMS-SEPAY M6)', () => {
  const awaiting = (extra: Record<string, unknown> = {}): ManageBookingView => ({
    ...view(),
    deposit: {
      state: 'awaiting',
      total: '500.000 ₫',
      required: '20.000 ₫',
      received: '0 ₫',
      outstanding: '20.000 ₫',
      transfer: {
        reference: 'JX0V7BTTFY',
        bankName: 'MB',
        accountNumber: '0000000001',
        accountHolder: 'SUNSET',
        qrPayload: 'SYNTHETIC-20000',
      },
      ...extra,
    } as ManageBookingView['deposit'],
  })
  const paid = (): ManageBookingView => ({
    ...view(),
    deposit: { state: 'paid', total: '500.000 ₫', required: '20.000 ₫', received: '20.000 ₫' },
  })

  it('chỉ đặt phòng đã xác nhận có cọc chờ hoặc gia hạn; khóa theo phiên xem', async () => {
    expect(awaitingDeposit(awaiting())).toBe(true)
    expect(awaitingDeposit(awaiting({ state: 'grace' }))).toBe(true)
    expect(awaitingDeposit(awaiting({ state: 'cancel-pending' }))).toBe(false)
    expect(awaitingDeposit(paid())).toBe(false)
    expect(awaitingDeposit({ ...awaiting(), status: 'CANCELLED' })).toBe(false)
    expect(awaitingDeposit(view())).toBe(false)
    await opened(shown('view-a', awaiting()))
    expect(depositWatchKey(controller.get())).toBe('manage:view-a')
  })

  it('không tự kiểm tra khi lệnh hủy đang gửi, chưa rõ hoặc đang đóng phiên', async () => {
    await opened(shown('view-a', awaiting(), { cancelUnresolved: true }))
    expect(controller.get().cancel.open).toBe('unknown')
    expect(depositWatchKey(controller.get())).toBeUndefined()
    const { session } = controller.get()
    // Không có lệnh hủy nào chưa rõ thì phiên này được tự kiểm tra; đang gửi hoặc đang đóng thì không.
    expect(depositWatchKey({ session, cancel: { sending: false } })).toBe('manage:view-a')
    expect(depositWatchKey({ session, cancel: { sending: true } })).toBeUndefined()
    expect(
      depositWatchKey({ session: { ...session, closing: true }, cancel: { sending: false } }),
    ).toBeUndefined()
  })

  it('vẫn chờ cọc: một lời đọc chi tiết, không hiện "đang cập nhật", tiếp tục', async () => {
    await opened(shown('view-a', awaiting()))
    const wait = deferred<DetailResponse>()
    api.readBooking.answers.push(wait.promise)
    const polling = controller.poll('vi')
    expect(controller.get().session.refreshing).toBe(false)
    wait.resolve(shown('view-a', awaiting()))
    expect(await polling).toEqual({ kind: 'continue' })
    expect(api.readBooking).toHaveBeenCalledTimes(2)
    expect(api.readBooking).toHaveBeenLastCalledWith({ locale: 'vi', watch: true })
  })

  it('lần tự kiểm tra không có danh mục loại phòng: giữ phần phòng của lần đọc đầy đủ, cập nhật phần còn lại (PERF-1C)', async () => {
    const full = awaiting({
      rooms: [{ name: 'Phòng đôi', quantity: 1, slug: 'phong-doi', image: { src: '/media/room-types/x.jpg', alt: 'Phòng đôi' } }],
    })
    await opened(shown('view-a', full))
    const stripped = { ...awaiting({ received: '5.000 ₫', outstanding: '15.000 ₫' }), rooms: [{ name: 'Phòng đôi', quantity: 1 }] }
    api.readBooking.answers.push(shown('view-a', stripped))
    expect(await controller.poll('vi')).toEqual({ kind: 'continue' })
    const booking = controller.get().session.booking
    expect(booking?.rooms).toEqual(full.rooms)
    expect(booking?.deposit).toMatchObject({ received: '5.000 ₫', outstanding: '15.000 ₫' })
  })

  it('lần bấm kiểm tra gặp giới hạn: trả kết quả để thời gian chờ Retry-After dùng chung', async () => {
    await opened(shown('view-a', awaiting()))
    api.readBooking.answers.push({ status: 'limited', retryAfterSeconds: 17 })
    expect(await controller.load('vi')).toEqual({ kind: 'limited', retryAfterSeconds: 17 })
  })

  it('cọc một phần: số tiền và mã QR mới, mã chuyển khoản giữ nguyên', async () => {
    await opened(shown('view-a', awaiting()))
    const partial = awaiting({
      received: '5.000 ₫',
      outstanding: '15.000 ₫',
      transfer: {
        reference: 'JX0V7BTTFY',
        bankName: 'MB',
        accountNumber: '0000000001',
        accountHolder: 'SUNSET',
        qrPayload: 'SYNTHETIC-15000',
      },
    })
    api.readBooking.answers.push(shown('view-a', partial))
    expect(await controller.poll('vi')).toEqual({ kind: 'continue' })
    expect(controller.get().session.booking).toEqual(partial)
  })

  it('đủ cọc: hiện "đã đặt cọc", dừng', async () => {
    await opened(shown('view-a', awaiting()))
    api.readBooking.answers.push(shown('view-a', paid()))
    expect(await controller.poll('vi')).toEqual({ kind: 'settled' })
    expect(controller.get().session.booking?.deposit?.state).toBe('paid')
  })

  it.each([
    ['hết phiên', { status: 'expired' } as DetailResponse, 'expired'],
    ['không còn phiên', { status: 'none' } as DetailResponse, 'none'],
  ])('%s: áp dụng như mọi lần đọc (bỏ dữ liệu) và dừng', async (_, answer, phase) => {
    await opened(shown('view-a', awaiting()))
    api.readBooking.answers.push(answer)
    expect(await controller.poll('vi')).toEqual({ kind: 'settled' })
    expect(controller.get().session.phase).toBe(phase)
    expect(controller.get().session.booking).toBeUndefined()
  })

  it.each([
    ['không đọc được', { status: 'unavailable' } as DetailResponse, { kind: 'failed' }],
    [
      'bị giới hạn',
      { status: 'limited', retryAfterSeconds: 25 } as DetailResponse,
      { kind: 'limited', retryAfterSeconds: 25 },
    ],
  ])(
    '%s: giữ đặt phòng và thông tin cọc, bỏ mã QR, dừng; không nói đã trả hay chưa',
    async (_, answer, tick) => {
      await opened(shown('view-a', awaiting()))
      api.readBooking.answers.push(answer)
      expect(await controller.poll('vi')).toEqual(tick)
      const { session } = controller.get()
      expect(session.phase).toBe('ready')
      const deposit = session.booking?.deposit
      expect(deposit?.state).toBe('awaiting')
      if (deposit?.state !== 'awaiting') throw new Error()
      expect(deposit.outstanding).toBe('20.000 ₫')
      expect(deposit.transfer?.reference).toBe('JX0V7BTTFY')
      expect(deposit.transfer?.qrPayload).toBeUndefined()
    },
  )

  it('khách bấm "Cập nhật" đang chạy: lần tự đọc nhường, không chồng request', async () => {
    await opened(shown('view-a', awaiting()))
    const wait = deferred<DetailResponse>()
    api.readBooking.answers.push(wait.promise)
    const manual = controller.load('vi')
    expect(await controller.poll('vi')).toEqual({ kind: 'skipped' })
    expect(api.readBooking).toHaveBeenCalledTimes(2)
    wait.resolve(shown('view-a', awaiting()))
    await manual
  })

  it('lần đọc mới hơn thay trong lúc chờ: bản tự đọc bị bỏ nhưng vẫn tính lượt', async () => {
    await opened(shown('view-a', awaiting()))
    const slow = deferred<DetailResponse>()
    api.readBooking.answers.push(slow.promise, shown('view-a', paid()))
    const polling = controller.poll('vi')
    await controller.load('vi')
    slow.resolve(shown('view-a', awaiting()))
    expect(await polling).toEqual({ kind: 'continue' })
    expect(controller.get().session.booking?.deposit?.state).toBe('paid')
  })

  it('đổi ngôn ngữ: lần tự đọc theo ngôn ngữ cũ không gửi', async () => {
    await opened(shown('view-a', awaiting()))
    expect(await controller.poll('en')).toEqual({ kind: 'skipped' })
    expect(api.readBooking).toHaveBeenCalledTimes(1)
  })

  it('không gia hạn phiên: hạn hiện tại theo server, không cộng thêm', async () => {
    await opened(shown('view-a', awaiting(), { expiresInSeconds: 60 }))
    await vi.advanceTimersByTimeAsync(30_000)
    api.readBooking.answers.push(shown('view-a', awaiting(), { expiresInSeconds: 30 }))
    await controller.poll('vi')
    await vi.advanceTimersByTimeAsync(30_000)
    expect(controller.get().session.phase).toBe('expired')
  })

  it('không bao giờ gửi lệnh hủy hay đổi liên kết', async () => {
    await opened(shown('view-a', awaiting()))
    api.readBooking.answers.push({ status: 'unavailable' })
    await controller.poll('vi')
    expect(api.cancelBooking).not.toHaveBeenCalled()
    expect(api.openLink).not.toHaveBeenCalled()
  })
})
