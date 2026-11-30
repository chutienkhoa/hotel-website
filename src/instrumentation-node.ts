import { ConfigError, getServerConfig } from '@/lib/config/server'

// Kiểm tra cấu hình khi một instance server khởi tạo (đặc tả FE-01, R-30). Chỉ chạy ở runtime Node.js
// (được nạp từ instrumentation.ts), nên dùng được `process.exit` mà không cảnh báo Edge Runtime.
//
// Đã đo trên Next.js 16.4.6: nếu `register` chỉ ném lỗi, `next start` ghi log "Failed to prepare server"
// nhưng tiến trình VẪN CHẠY và trả 500 cho mọi request. Vì vậy ở production phải thoát tường minh để
// bộ giám sát tiến trình hoặc proxy thấy instance không sẵn sàng. Ở dev, ném lỗi để Next hiển thị lỗi.
// `next build` không gọi `register` nên build không cần bí mật (đã đo, xem docs/specs/FE-01/04).
export function validateConfigOnStartup(): void {
  try {
    getServerConfig()
  } catch (error) {
    if (error instanceof ConfigError && process.env.NODE_ENV === 'production') {
      // Thông điệp chỉ gồm tên biến và quy tắc, không có giá trị.
      console.error(error.message)
      process.exit(1)
    }
    throw error
  }
}
