import { handleExchange } from '@/features/manage-booking/exchange'

/** Đổi liên kết lấy phiên khi khách chủ động bấm (FE-08). Chỉ nhận `POST`: `GET`, `HEAD` không dùng liên kết. */
export async function POST(request: Request): Promise<Response> {
  return handleExchange(request)
}
