import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import vietnamese from '../../../../messages/vi.json'
import type { SaveEnvironment } from '@/features/payment/qr-image'
import { fixture } from '../../../../e2e/support/pms-contract'
import { decodeQr, rasterizeQrSvg } from '@/test/qr-raster'
import { renderIntl } from '@/test/render'
import { DepositColumns } from './DepositColumns'
import { VietQrCode, VietQrNotes } from './VietQrCode'

// Dữ liệu TỔNG HỢP, không thanh toán được: không phải payload VietQR, không có BIN hay tài khoản thật.
const SYNTHETIC = 'SYNTHETIC-NON-PAYABLE-QR-PAYLOAD-0001'
const AMOUNT = '1.200.000 ₫'
/** SVG của mã QR (biểu tượng của nút không có thuộc tính `width="232"`). */
const QR_SVG = 'svg[width="232"]'

const messages = { vi: vietnamese.payment.vietQr, en: en.payment.vietQr }

/** `rerender` của Testing Library không giữ bộ cung cấp chuỗi: bọc lại như `renderIntl`. */
const wrap = (ui: ReactElement) => (
  <NextIntlClientProvider locale="vi" messages={vietnamese} timeZone="Asia/Ho_Chi_Minh">
    {ui}
  </NextIntlClientProvider>
)

function stubCanvas(blob: Blob | null = new Blob(['png'], { type: 'image/png' })) {
  const context = {
    scale: vi.fn(),
    fillRect: vi.fn(),
    fill: vi.fn(),
    drawImage: vi.fn(),
    fillStyle: '',
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(blob))
  return context
}

function environment(overrides: Partial<SaveEnvironment> = {}): SaveEnvironment {
  return {
    prefersShare: false,
    createObjectURL: vi.fn(() => 'blob:test'),
    revokeObjectURL: vi.fn(),
    download: vi.fn(),
    ...overrides,
  }
}

describe('VietQrCode: hiển thị', () => {
  it.each(['vi', 'en'] as const)('vẽ QR cục bộ kèm số tiền và lời nhắc (%s)', (locale) => {
    const { container } = renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} />, locale)
    const text = messages[locale]
    expect(screen.getByRole('heading', { name: text.title })).not.toBeNull()
    expect(screen.getByText(AMOUNT)).not.toBeNull()
    expect(
      screen.getByRole('img', { name: text.imageLabel.replace('{amount}', AMOUNT) }),
    ).not.toBeNull()
    expect(screen.getByText(text.verifyHolder)).not.toBeNull()
    expect(screen.getByText(text.manualFallback)).not.toBeNull()
    expect(screen.getByRole('button', { name: text.save })).not.toBeNull()
    // SVG cục bộ, nền trắng nét đen, có viền yên tĩnh (viewBox lớn hơn số module bằng 2 × 4).
    const svg = container.querySelector(QR_SVG)
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    // Chỉ khung bao ngoài là ảnh có nhãn; SVG bên trong không phải ảnh thứ hai.
    expect(svg?.getAttribute('role')).toBe('presentation')
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg?.querySelector('path[fill="black"]')).not.toBeNull()
    expect(svg?.querySelector('path[fill="white"]')).not.toBeNull()
  })

  it('hai bộ chuỗi VI và EN có cùng khóa', () => {
    expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort())
  })

  it('payload khác nhau cho hình khác nhau; số tiền lấy nguyên văn từ props, không tự tính', () => {
    const first = renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} />)
    const a = first.container.querySelector(`${QR_SVG} path`)?.getAttribute('d')
    first.unmount()
    const second = renderIntl(<VietQrCode payload={`${SYNTHETIC}-B`} amount="300.000 ₫" />)
    expect(second.container.querySelector(`${QR_SVG} path`)?.getAttribute('d')).not.toBe(a)
    expect(screen.getByText('300.000 ₫')).not.toBeNull()
  })
})

describe('VietQrCode: đầu vào thiếu hoặc không hợp lệ không vẽ gì', () => {
  it.each([
    ['không payload', undefined, AMOUNT],
    ['payload rỗng', '', AMOUNT],
    ['payload toàn khoảng trắng nhưng thiếu số tiền', SYNTHETIC, undefined],
    ['số tiền rỗng', SYNTHETIC, '   '],
    ['payload có ký tự điều khiển', 'ABC\u0000DEF', AMOUNT],
    ['payload có chữ có dấu', 'Thanh toán', AMOUNT],
    ['payload quá dài', 'A'.repeat(513), AMOUNT],
  ])('%s', (_name, payload, amount) => {
    const { container } = renderIntl(<VietQrCode payload={payload} amount={amount} />)
    expect(container.innerHTML).toBe('')
  })

  it('kiểu không phải chuỗi (dữ liệu hỏng) cũng không làm lỗi trang', () => {
    const { container } = renderIntl(
      <VietQrCode payload={{ evil: true } as unknown as string} amount={42 as unknown as string} />,
    )
    expect(container.innerHTML).toBe('')
  })

  it('không vẽ QR cũ khi payload bị bỏ (không làm mới được): mã biến mất, không giữ lại', () => {
    const { container, rerender } = renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} />)
    expect(container.querySelector(QR_SVG)).not.toBeNull()
    rerender(wrap(<VietQrCode amount={AMOUNT} />))
    expect(container.querySelector(QR_SVG)).toBeNull()
    expect(screen.queryByText(AMOUNT)).toBeNull()
  })

  it('payload mới thay hẳn mã cũ và đặt lại trạng thái đã lưu', async () => {
    stubCanvas()
    const env = environment()
    const { rerender } = renderIntl(
      <VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />,
    )
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await waitFor(() => expect(screen.getByText(messages.vi.saved)).not.toBeNull())
    rerender(
      wrap(<VietQrCode payload={`${SYNTHETIC}-NEW`} amount="100.000 ₫" saveEnvironment={env} />),
    )
    expect(screen.queryByText(messages.vi.saved)).toBeNull()
  })
})

describe('VietQrCode: lưu ảnh', () => {
  beforeEach(() => vi.useRealTimers())
  afterEach(() => vi.restoreAllMocks())

  it('máy tính: tải PNG xuống, thu hồi địa chỉ tạm, báo đã lưu', async () => {
    const context = stubCanvas()
    const env = environment()
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />)
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await waitFor(() => expect(screen.getByText(messages.vi.saved)).not.toBeNull())
    expect(env.download).toHaveBeenCalledWith('blob:test', 'vietqr.png')
    // jsdom không có Path2D nên thư viện vẽ từng ô bằng `fillRect`; trình duyệt thật dùng `fill`.
    expect(context.fill.mock.calls.length + context.fillRect.mock.calls.length).toBeGreaterThan(0)
    // Canvas tạm được gỡ sau khi lưu.
    expect(document.querySelector('canvas')).toBeNull()
    await waitFor(() => expect(env.revokeObjectURL).toHaveBeenCalledWith('blob:test'), {
      timeout: 2000,
    })
  })

  it('điện thoại: dùng bảng chia sẻ hệ điều hành với tệp PNG', async () => {
    stubCanvas()
    const share = vi.fn<(data: ShareData) => Promise<void>>(async () => undefined)
    const env = environment({ prefersShare: true, share, canShare: () => true })
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />)
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await waitFor(() => expect(screen.getByText(messages.vi.saved)).not.toBeNull())
    const shared = share.mock.calls[0]?.[0] as ShareData
    expect(shared.files?.[0]?.name).toBe('vietqr.png')
    expect(shared.files?.[0]?.type).toBe('image/png')
    expect(env.download).not.toHaveBeenCalled()
  })

  it('điện thoại không chia sẻ được tệp: rơi về tải xuống', async () => {
    stubCanvas()
    const env = environment({ prefersShare: true, share: vi.fn(), canShare: () => false })
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />)
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await waitFor(() => expect(env.download).toHaveBeenCalled())
  })

  it('khách đóng bảng chia sẻ: không báo lỗi, không báo đã lưu', async () => {
    stubCanvas()
    const share = vi.fn(async () => {
      throw new DOMException('cancelled', 'AbortError')
    })
    const env = environment({ prefersShare: true, share, canShare: () => true })
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />)
    const button = screen.getByRole('button', { name: messages.vi.save })
    fireEvent.click(button)
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
    expect(screen.queryByText(messages.vi.saved)).toBeNull()
    expect(screen.queryByText(messages.vi.saveFailed)).toBeNull()
    expect(env.download).not.toHaveBeenCalled()
  })

  it('trình duyệt không tạo được PNG: báo lỗi nhẹ và hướng về thông tin chuyển khoản', async () => {
    stubCanvas(null)
    const env = environment()
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />, 'en')
    fireEvent.click(screen.getByRole('button', { name: messages.en.save }))
    await waitFor(() => expect(screen.getByText(messages.en.saveFailed)).not.toBeNull())
    expect(env.download).not.toHaveBeenCalled()
  })

  it('tải xuống lỗi: báo lỗi nhẹ, trang không vỡ', async () => {
    stubCanvas()
    const env = environment({
      download: vi.fn(() => {
        throw new Error('blocked')
      }),
    })
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={env} />)
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await waitFor(() => expect(screen.getByText(messages.vi.saveFailed)).not.toBeNull())
  })
})

describe('VietQrCode: không rò rỉ', () => {
  afterEach(() => vi.restoreAllMocks())

  it('không gọi mạng, không ghi log, không lưu vào bộ nhớ trình duyệt', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const logs = [
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
      vi.spyOn(console, 'debug'),
    ]
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    stubCanvas()
    renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} saveEnvironment={environment()} />)
    fireEvent.click(screen.getByRole('button', { name: messages.vi.save }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    for (const spy of logs) expect(spy).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
    // Payload không xuất hiện ở chữ hiển thị hay thuộc tính nào ngoài hình vẽ.
    expect(document.body.innerHTML).not.toContain(SYNTHETIC)
  })
})

describe('VietQrCode: vòng tròn giải mã (jsqr, chỉ trong test)', () => {
  // Mã giải ra đúng chuỗi PMS cấp. Chuỗi tổng hợp không thanh toán được; chuỗi của fixture PMS dùng tài khoản giả.
  // Giải mã tự động không chứng minh ứng dụng ngân hàng chấp nhận.
  const FROM_FIXTURE = fixture('booking-status.confirmed.deposit-awaiting-qr').booking.deposit
    .instruction.qr.payload
  const DENSE = Array.from(
    { length: 8 },
    (_, i) => `SYNTHETIC-NON-PAYABLE-BLOCK-${i}-ABCDEFGHIJ`,
  ).join('|')

  it.each([
    ['ngắn', SYNTHETIC],
    ['dày', DENSE],
    ['payload của fixture PMS-WEB-03', FROM_FIXTURE],
    ['255 ký tự (trần của hợp đồng)', `000201010212${'X'.repeat(231)}6304ABCD`],
  ])('hình đang hiển thị (%s) giải ra đúng chuỗi gốc', (_name, payload) => {
    const { container } = renderIntl(<VietQrCode payload={payload} amount={AMOUNT} />)
    const svg = container.querySelector(QR_SVG)!
    expect(decodeQr(rasterizeQrSvg(svg))).toBe(payload)
  })

  it('chuỗi khác cho hình giải ra chuỗi khác', () => {
    const a = renderIntl(<VietQrCode payload={SYNTHETIC} amount={AMOUNT} />)
    const first = decodeQr(rasterizeQrSvg(a.container.querySelector(QR_SVG)!))
    a.unmount()
    const b = renderIntl(<VietQrCode payload={`${SYNTHETIC}-B`} amount={AMOUNT} />)
    expect(decodeQr(rasterizeQrSvg(b.container.querySelector(QR_SVG)!))).not.toBe(first)
  })
})

describe('VietQrCode: biến thể cột của thẻ cọc ba cột', () => {
  it('không viền, không lưu ý trong khối (lưu ý đứng ở chân thẻ); vẫn đủ tiêu đề, số tiền, mã, nút lưu', () => {
    const { container } = renderIntl(
      <VietQrCode variant="column" payload={SYNTHETIC} amount={AMOUNT} />,
    )
    const section = container.querySelector('section')!
    expect(section.className).not.toContain('border')
    expect(section.className).not.toContain('mt-4')
    expect(screen.getByRole('heading', { name: messages.vi.title })).toBeTruthy()
    expect(screen.getByText(AMOUNT)).toBeTruthy()
    expect(container.querySelector(QR_SVG)).not.toBeNull()
    expect(screen.getByRole('button', { name: messages.vi.save })).toBeTruthy()
    expect(screen.queryByText(messages.vi.verifyHolder)).toBeNull()
    expect(screen.queryByText(messages.vi.manualFallback)).toBeNull()
  })

  it('đầu vào hỏng vẫn không vẽ gì ở biến thể cột', () => {
    const { container } = renderIntl(
      <VietQrCode variant="column" payload="Thanh toán" amount={AMOUNT} />,
    )
    expect(container.innerHTML).toBe('')
  })

  it.each(['vi', 'en'] as const)('VietQrNotes: hai lưu ý (%s)', (locale) => {
    renderIntl(<VietQrNotes />, locale)
    expect(screen.getByText(messages[locale].verifyHolder)).toBeTruthy()
    expect(screen.getByText(messages[locale].manualFallback)).toBeTruthy()
  })
})

describe('DepositColumns', () => {
  const grid = (container: HTMLElement) => container.querySelector('.grid')!
  it('có VietQR: ba cột ở thẻ rộng, VietQR chiếm hàng hai ở thẻ vừa', () => {
    const { container } = renderIntl(
      <DepositColumns details={<p>a</p>} transfer={<p>b</p>} qr={<p>c</p>} />,
    )
    expect(grid(container).children).toHaveLength(3)
    expect(grid(container).className).toContain('@4xl:grid-cols-[')
    expect((grid(container).children[2] as HTMLElement).className).toContain('@xl:col-span-2')
  })

  it('không VietQR: hai cột, không chừa cột thứ ba', () => {
    const { container } = renderIntl(<DepositColumns details={<p>a</p>} transfer={<p>b</p>} />)
    expect(grid(container).children).toHaveLength(2)
    expect(grid(container).className).toContain('@xl:grid-cols-2')
    expect(grid(container).className).not.toContain('@4xl:grid-cols-')
  })
})
