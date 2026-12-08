import 'server-only'
import { z } from 'zod'
import { exchangeManageToken } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptManage, deliveryOf, limitRefusal, reply } from './api'
import { newSession, sessionCookie } from './session'

/**
 * `POST /api/manage-booking/exchange`: đổi token của liên kết (dùng MỘT lần) lấy phiên. Chỉ `POST` do khách chủ động
 * bấm; `GET`, `HEAD`, xem trước liên kết hay trình quét thư không tới được PMS. Đúng một lời gọi, không tự gửi lại.
 * Phiên nằm trong cookie mã hóa; trình duyệt không nhận token nào.
 */

const body = z.strictObject({ token: z.string().max(512) })
// Token của PMS là base64url (43 ký tự); hợp đồng đòi ít nhất 22, PMS nhận tối đa 128.
const TOKEN = /^[A-Za-z0-9_-]{22,128}$/

export async function handleExchange(request: Request): Promise<Response> {
  const accepted = await acceptManage(request, body)
  if ('refusal' in accepted) return accepted.refusal
  const { token } = accepted.data
  // Hình dạng sai trả lời như liên kết hỏng: không gọi PMS.
  if (!TOKEN.test(token)) return reply({ status: 'link-invalid' })
  const limited = limitRefusal('exchange', request)
  if (limited) return limited

  const startedAt = Date.now()
  const result = await exchangeManageToken(token, pmsContextFrom(request.headers))
  // Liên kết hỏng không đụng tới phiên đang có trên trình duyệt.
  if (result.ok) {
    const session = newSession(result.data.sessionToken, result.data.expiresAt, startedAt)
    return session
      ? reply({ status: 'ok' }, { cookie: sessionCookie(session) })
      : reply({ status: 'unknown' }, { status: 502 })
  }
  const { failure } = result
  if (
    failure.kind === 'pms-error' &&
    (failure.category === 'session-invalid' || failure.category === 'invalid-input')
  ) {
    return reply({ status: 'link-invalid' })
  }
  const delivery = deliveryOf(failure)
  if (delivery.kind === 'limited') {
    return reply({ status: 'limited', retryAfterSeconds: delivery.retryAfterSeconds })
  }
  return delivery.kind === 'not-processed'
    ? reply({ status: 'unavailable' })
    : reply({ status: 'unknown' }, { status: 502 })
}
