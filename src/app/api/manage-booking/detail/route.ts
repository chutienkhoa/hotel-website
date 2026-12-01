import { handleDetail } from '@/features/manage-booking/detail'

/** Đặt phòng của phiên trong cookie (FE-08). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleDetail(request)
}
