// Định dạng tiền từ CHUỖI thập phân của PMS (không qua `number`, không cộng, nhân hay làm tròn giá). Chỉ dùng ở
// server để mọi trình duyệt thấy cùng một chuỗi.

const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(amount: string, currency: 'VND' | 'USD', locale: 'vi' | 'en'): string {
  const key = `${locale}|${currency}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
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
