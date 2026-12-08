import 'server-only'
import { z } from 'zod'
import { getServerConfig } from '@/lib/config/server'
import type { ChallengeAction, ChallengeRefusal } from './actions'

// Xác minh token Turnstile ở server (FE-09 M4). Chỉ gửi bí mật và token tới Siteverify: không gửi `remoteip`, không
// ghi token, bí mật hay dữ liệu khách vào log. Mọi trường hợp không chắc chắn đều từ chối (fail closed); không tự
// gọi lại.

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
export const VERIFY_TIMEOUT_MS = 5_000
export const MAX_TOKEN_LENGTH = 2048
/** Hostname Siteverify trả khi dùng khóa thử (tài liệu Cloudflare; không kèm `action`). */
const TEST_HOSTNAME = 'example.com'
/** Mã lỗi do token. Mã khác (bí mật sai, yêu cầu sai, lỗi nội bộ) là lỗi cấu hình hoặc nhà cung cấp. */
const TOKEN_ERRORS = new Set([
  'missing-input-response',
  'invalid-input-response',
  'timeout-or-duplicate',
])

const answerSchema = z.object({
  success: z.boolean(),
  hostname: z.string().optional(),
  action: z.string().optional(),
  'error-codes': z.array(z.string()).optional(),
})

export type ChallengeResult = 'passed' | ChallengeRefusal

/** Một dòng log cố định, không có giá trị nào từ request. */
function warn(reason: 'not-configured' | 'unreachable' | 'rejected-request' | 'mismatch'): void {
  console.warn(JSON.stringify({ event: 'turnstile_unverified', reason }))
}

export async function verifyChallenge(
  token: string | undefined,
  action: ChallengeAction,
): Promise<ChallengeResult> {
  const { turnstile, allowedHosts } = getServerConfig()
  if (!turnstile) {
    warn('not-configured')
    return 'unavailable'
  }
  if (!token || token.length > MAX_TOKEN_LENGTH) return 'failed'

  let answer: z.infer<typeof answerSchema>
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret: turnstile.secretKey, response: token }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    })
    if (!response.ok) throw new Error('siteverify status')
    answer = answerSchema.parse(await response.json())
  } catch {
    warn('unreachable')
    return 'unavailable'
  }

  if (!answer.success) {
    const codes = answer['error-codes'] ?? []
    if (codes.length > 0 && codes.every((code) => TOKEN_ERRORS.has(code))) return 'failed'
    warn('rejected-request')
    return 'unavailable'
  }
  const expected = turnstile.testing
    ? answer.hostname === TEST_HOSTNAME
    : answer.action === action &&
      allowedHosts.some((host) => new URL(`http://${host}`).hostname === answer.hostname)
  if (!expected) {
    warn('mismatch')
    return 'failed'
  }
  return 'passed'
}
