import { handleCancel } from '@/features/manage-booking/cancel'

/** Hủy đặt phòng của phiên (FE-08). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleCancel(request)
}
