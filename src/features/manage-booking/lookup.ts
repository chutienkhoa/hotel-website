import 'server-only'
import { z } from 'zod'
import { requestManageLink, type PmsFailure } from '@/lib/pms'
import { pmsContextFrom } from '@/lib/request/pms-context'
import { acceptManage, deliveryOf, limitRefusal, reply } from './api'
import { checkLookup } from './input'
import type { LookupErrors } from './model'

/**
 * `POST /api/manage-booking/lookup`: xin liên kết qua email. PMS trả `202` giống nhau dù đặt phòng có khớp hay không;
 * website giữ nguyên, không thêm nhánh nào phụ thuộc đặt phòng và không trả lại mã hay email.
 */

// Trần rộng hơn quy tắc để lỗi độ dài hiện đúng ô thay vì thành lỗi chung.
const body = z.strictObject({ reference: z.string().max(200), email: z.string().max(2000) })

/** `400 INVALID_INPUT` của PMS chỉ nói về hình dạng đầu vào, không về đặt phòng. */
function pmsFields(failure: PmsFailure): LookupErrors | undefined {
  if (failure.kind !== 'pms-error' || failure.category !== 'invalid-input') return undefined
  const errors: LookupErrors = {}
  for (const { field, code } of failure.fields) {
    if (field !== 'reference' && field !== 'email') continue
    errors[field] = code === 'REQUIRED' ? 'required' : 'invalid'
  }
  return errors
}

export async function handleLookup(request: Request): Promise<Response> {
  const accepted = await acceptManage(request, body, {
    invalid: () => reply({ status: 'invalid', fields: {} }),
  })
  if ('refusal' in accepted) return accepted.refusal
  const checked = checkLookup(accepted.data)
  if (!checked.ok) return reply({ status: 'invalid', fields: checked.errors })
  const limited = limitRefusal('lookup', request)
  if (limited) return limited

  const result = await requestManageLink(checked.value, pmsContextFrom(request.headers))
  if (result.ok) return reply({ status: 'sent' }, { status: 202 })
  const fields = pmsFields(result.failure)
  if (fields) return reply({ status: 'invalid', fields })
  const delivery = deliveryOf(result.failure)
  if (delivery.kind === 'limited') {
    return reply({ status: 'limited', retryAfterSeconds: delivery.retryAfterSeconds })
  }
  return delivery.kind === 'not-processed'
    ? reply({ status: 'unavailable' })
    : reply({ status: 'unknown' }, { status: 502 })
}
