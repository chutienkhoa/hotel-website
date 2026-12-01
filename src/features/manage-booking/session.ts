import 'server-only'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { seal, unseal } from '@/features/booking/seal'
import { getServerConfig } from '@/lib/config/server'

// Phiên quản lý đặt phòng trên trình duyệt (ADR 035, FE-08/02 mục 4): cookie mã hóa, `HttpOnly`, `SameSite=Strict`,
// chỉ gửi tới `/api/manage-booking`; `Secure` khi website chạy HTTPS. Chỉ chứa phiên PMS và trạng thái lần hủy:
// không chứa dữ liệu khách hay đặt phòng. Tách hẳn cookie lần đặt phòng (khác tên, đường dẫn, khóa và schema).

export const MANAGE_COOKIE = 'hb_manage'
export const MANAGE_COOKIE_PATH = '/api/manage-booking'
/** Hạn phiên của PMS (BE-19: 20 phút, không gia hạn). Website không bao giờ giữ lâu hơn. */
export const MAX_SESSION_MS = 20 * 60_000

const randomId = () => randomBytes(16).toString('base64url')
const id = z.string().regex(/^[A-Za-z0-9_-]{22}$/)

const sessionSchema = z.strictObject({
  kind: z.literal('manage-session'),
  /** Mã ngẫu nhiên của phiên đang xem; trình duyệt được biết, không cho quyền gì ngoài cookie. */
  viewId: id,
  /** Phiên của PMS. Bí mật: không ra JavaScript, không log. */
  token: z.string().min(22).max(512),
  expiresAt: z.number().int().positive(),
  cancel: z.strictObject({
    /** Đổi sau mỗi lần PMS từ chối xác định; giữ nguyên khi chưa rõ để gửi lại cùng khóa. */
    nonce: id,
    /** Đã gửi yêu cầu hủy mà chưa biết kết quả. */
    unresolved: z.boolean(),
  }),
})

export type ManageSession = z.infer<typeof sessionSchema>

/**
 * Phiên mới từ câu trả lời đổi liên kết. Hết hạn ở mốc sớm hơn giữa hạn PMS nêu và 20 phút kể từ lúc website BẮT ĐẦU
 * gọi (PMS tạo phiên sau mốc đó), nên đồng hồ lệch cũng không kéo dài phiên. `undefined` khi mốc đó đã qua.
 */
export function newSession(
  token: string,
  pmsExpiresAt: string,
  startedAt: number,
): ManageSession | undefined {
  const expiresAt = Math.min(Date.parse(pmsExpiresAt), startedAt + MAX_SESSION_MS)
  if (!(expiresAt > Date.now())) return undefined
  return {
    kind: 'manage-session',
    viewId: randomId(),
    token,
    expiresAt,
    cancel: { nonce: randomId(), unresolved: false },
  }
}

/** Lần hủy kế tiếp là một hành động mới (khóa mới). Hạn phiên giữ nguyên. */
export const withNewCancelAttempt = (session: ManageSession): ManageSession => ({
  ...session,
  cancel: { nonce: randomId(), unresolved: false },
})

export const withCancelUnresolved = (
  session: ManageSession,
  unresolved: boolean,
): ManageSession => ({ ...session, cancel: { ...session.cancel, unresolved } })

export type SessionRead =
  | { state: 'none' }
  /** Cookie bị sửa, hỏng hoặc niêm phong bằng bí mật hay mục đích khác. */
  | { state: 'invalid' }
  | { state: 'expired' }
  | { state: 'ok'; session: ManageSession }

function cookieValue(request: Request): string | undefined {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === MANAGE_COOKIE) return part.slice(at + 1).trim()
  }
  return undefined
}

/** Server tự kiểm hạn, không dựa vào việc trình duyệt đã bỏ cookie hay chưa. */
export function readSession(request: Request, now = Date.now()): SessionRead {
  const value = cookieValue(request)
  if (!value) return { state: 'none' }
  const parsed = sessionSchema.safeParse(unseal('manage-session', value))
  if (!parsed.success) return { state: 'invalid' }
  if (now >= parsed.data.expiresAt) return { state: 'expired' }
  return { state: 'ok', session: parsed.data }
}

function cookie(value: string, maxAge: number): string {
  const secure = new URL(getServerConfig().canonicalOrigin).protocol === 'https:'
  return [
    `${MANAGE_COOKIE}=${value}`,
    `Path=${MANAGE_COOKIE_PATH}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Strict',
    ...(secure ? ['Secure'] : []),
  ].join('; ')
}

/** Giá trị header `Set-Cookie` xóa phiên ở trình duyệt. Không thu hồi phiên ở PMS (PMS không hỗ trợ). */
export const clearedSessionCookie = (): string => cookie('', 0)

/** Giá trị header `Set-Cookie`. `Max-Age` là thời gian CÒN LẠI: ghi lại cookie không gia hạn phiên. */
export function sessionCookie(session: ManageSession, now = Date.now()): string {
  const seconds = Math.floor((session.expiresAt - now) / 1000)
  if (seconds <= 0) return clearedSessionCookie()
  const sealed = seal('manage-session', session)
  // Cửa nào ghi cookie cũng đã kiểm bí mật trước đó.
  if (sealed === undefined) throw new Error('Manage booking session cookie unavailable')
  return cookie(sealed, seconds)
}
