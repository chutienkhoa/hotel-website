// Điều kiện tối thiểu để VẼ một mã QR thanh toán (PMS-WEB-03 M5A). Đây là kiểm tra an toàn khi vẽ, không phải hợp
// đồng dữ liệu: website coi `payload` là chuỗi mờ do PMS sinh, không đọc, không dựng lại, không kiểm CRC hay định
// dạng VietQR. Hợp đồng chính thức (độ dài, mẫu) do PMS M4B chốt và vào schema canonical ở M5B.

/** Trần cho an toàn khi vẽ; một mã chuyển khoản thật ngắn hơn nhiều. */
export const QR_PAYLOAD_MAX_LENGTH = 512

const PRINTABLE_ASCII = /^[\x20-\x7E]+$/

export type QrInput = { payload: unknown; amount: unknown }

export type RenderableQr = { payload: string; amount: string }

/**
 * Đầu vào đã kiểm để vẽ, hoặc `undefined`: payload là chuỗi ASCII in được, không rỗng, không quá dài; số tiền hiển
 * thị không rỗng (khách phải thấy số tiền cạnh mã).
 */
export function renderableQr({ payload, amount }: QrInput): RenderableQr | undefined {
  if (typeof payload !== 'string' || typeof amount !== 'string') return undefined
  if (payload.length > QR_PAYLOAD_MAX_LENGTH || !PRINTABLE_ASCII.test(payload)) return undefined
  if (amount.trim() === '') return undefined
  return { payload, amount }
}
