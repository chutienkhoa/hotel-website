import 'server-only'
import { z } from 'zod'
import { acceptManage, reply } from './api'
import { clearedSessionCookie } from './session'

/**
 * `POST /api/manage-booking/close` (Q8-5): xóa phiên trên trình duyệt này. Không gọi PMS: PMS không có thao tác thu
 * hồi, phiên phía PMS tự hết hạn.
 */
export async function handleClose(request: Request): Promise<Response> {
  const accepted = await acceptManage(request, z.strictObject({}), { secretRequired: false })
  if ('refusal' in accepted) return accepted.refusal
  return reply({ status: 'closed' }, { cookie: clearedSessionCookie() })
}
