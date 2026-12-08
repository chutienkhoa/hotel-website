import { handleQuote } from '@/features/booking/quote'

/** Cửa cùng origin để trình duyệt lấy báo giá (FE-06). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleQuote(request)
}
