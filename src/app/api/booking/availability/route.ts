import { handleAvailability } from '@/features/booking/availability'

/** Cửa cùng origin để trình duyệt tìm phòng trống (FE-06). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleAvailability(request)
}
