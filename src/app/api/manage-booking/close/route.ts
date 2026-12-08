import { handleClose } from '@/features/manage-booking/close'

/** Đóng phiên xem trên trình duyệt này (FE-08). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleClose(request)
}
