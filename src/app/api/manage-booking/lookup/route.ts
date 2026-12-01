import { handleLookup } from '@/features/manage-booking/lookup'

/** Xin liên kết quản lý đặt phòng qua email (FE-08). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleLookup(request)
}
