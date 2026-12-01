import { handleStatus } from '@/features/booking/status'

/** Kiểm kết quả của lần đặt phòng đang giữ trong cookie (FE-07). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleStatus(request)
}
