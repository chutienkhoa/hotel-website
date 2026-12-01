import { handleAttempt } from '@/features/booking/attempt'

/** Mở một lần đặt phòng cho một báo giá (FE-07). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleAttempt(request)
}
