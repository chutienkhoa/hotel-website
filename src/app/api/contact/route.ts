import { handleContactInquiry } from '@/features/contact/submit'

/** Cửa cùng origin duy nhất để trình duyệt gửi lời nhắn liên hệ (ADR 030). Chỉ nhận `POST`. */
export async function POST(request: Request): Promise<Response> {
  return handleContactInquiry(request)
}
