import { LOCALES, type AppLocale } from '@/i18n/locales'

// Định dạng tiền từ CHUỖI thập phân của PMS (không qua `number`, không cộng, nhân hay làm tròn giá). Chỉ dùng ở
// server để mọi trình duyệt thấy cùng một chuỗi. Ngoại lệ duy nhất là giá trung bình đêm ở thẻ phòng (chỉ hiển thị).

const formatters = new Map<string, Intl.NumberFormat>()

/** Locale chỉ đổi cách viết; đơn vị tiền luôn là của PMS. */
export function formatMoney(amount: string, currency: 'VND' | 'USD', locale: AppLocale): string {
  const key = `${locale}|${currency}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALES[locale].intl, {
      style: 'currency',
      currency,
      // VND thường không có phần lẻ; nếu PMS trả phần lẻ thì hiện đúng, không làm tròn.
      ...(currency === 'VND' ? { minimumFractionDigits: 0, maximumFractionDigits: 2 } : {}),
    })
    formatters.set(key, formatter)
  }
  // `Intl` nhận chuỗi thập phân và giữ nguyên độ chính xác; chuỗi đã được schema hợp đồng kiểm.
  return formatter.format(amount as `${number}`)
}

/** Số chữ số thập phân nhiều nhất của tiền trong hợp đồng. */
const SCALE = 6

/**
 * Giá trung bình một đêm của một phòng, CHỈ ĐỂ HIỂN THỊ ở thẻ phòng (PO 2026-12-01, FE-06): tổng cả kỳ do PMS trả
 * chia số đêm, làm tròn nửa lên tới đồng (VND) hoặc xu (USD). Một đêm thì là đúng số của PMS. Không dùng kết quả để
 * cộng, so sánh hay gửi đi. Tính bằng số nguyên, không qua `number`.
 */
export function averagePerNight(subtotal: string, nights: number, currency: 'VND' | 'USD'): string {
  if (nights === 1) return subtotal
  const places = currency === 'VND' ? 0 : 2
  const [whole = '0', fraction = ''] = subtotal.split('.')
  const scaled = BigInt(whole + fraction.padEnd(SCALE, '0'))
  const divisor = BigInt(nights) * 10n ** BigInt(SCALE - places)
  const minor = ((scaled * 2n + divisor) / (divisor * 2n)).toString().padStart(places + 1, '0')
  return places === 0 ? minor : `${minor.slice(0, -places)}.${minor.slice(-places)}`
}
