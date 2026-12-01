import { handleSubmit } from '@/features/booking/submit'

/** Gửi lần đặt phòng đang giữ trong cookie (FE-07). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleSubmit(request)
}
