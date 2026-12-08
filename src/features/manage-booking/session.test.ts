// @vitest-environment node
// Tách miền giữa cookie FE-07 và FE-08, tương thích định dạng FE-07, và vòng đời phiên (Q8-8, ADR 035).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ATTEMPT_COOKIE,
  newAttempt,
  readAttempt,
  attemptCookie,
} from '@/features/booking/attempt-cookie'
import { idempotencyKeyFor, manageCancelKeyFor, seal, unseal } from '@/features/booking/seal'
import { resetServerConfigForTests } from '@/lib/config/server'
import { pointWebsiteAt } from '../../../e2e/support/pms-harness'
import {
  MANAGE_COOKIE,
  MAX_SESSION_MS,
  newSession,
  readSession,
  sessionCookie,
  withCancelUnresolved,
  withNewCancelAttempt,
} from './session'

const SECRET = 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-VECTOR'
const TOKEN = 'pms-session-probe-00000000000000000000000000'

beforeEach(() => {
  pointWebsiteAt('http://localhost:8080')
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', SECRET)
  resetServerConfigForTests()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  resetServerConfigForTests()
})

const request = (cookie: string) =>
  new Request('http://localhost:3000/api/x', { method: 'POST', headers: { cookie } })

const valueOf = (setCookie: string) => setCookie.slice(setCookie.indexOf('=') + 1).split(';')[0]!

function manage() {
  const now = Date.now()
  return newSession(TOKEN, new Date(now + MAX_SESSION_MS).toISOString(), now)!
}

const attempt = () =>
  newAttempt(
    {
      quoteId: 'b7e1c2d3-0000-4000-8000-000000000001',
      issuedAt: Date.now(),
      expiresAt: Date.now() + 900_000,
      stay: { checkIn: '2027-03-16', checkOut: '2027-03-17', adults: 2, children: 0 },
      rooms: [{ slug: 'double-room', code: 'DBL-SEA', quantity: 1 }],
      mode: 'INSTANT',
      cancellationRevision: 3,
      depositRevision: 9,
    },
    Date.now(),
  )

describe('định dạng của FE-07 không đổi', () => {
  // Vector tạo bằng mã ở HEAD `aa362a4`, trước khi thêm mục đích mới.
  it('báo giá và cookie đã niêm phong trước FE-08 vẫn mở được', () => {
    expect(unseal('quote', 'deYaDzFbC9NyCTi1TpFegLhFsFZ6UhZFMAQNDuRprh5eZADzYaZUnqzj2Sb2')).toEqual(
      {
        probe: 'quote',
      },
    )
    expect(
      unseal('attempt', 'LPfrzMugc9CAwkScDVsA8fkCt1QOf7Oy4jenqPyl3HVCNRAd-P_hZTQJsy6GGeE'),
    ).toEqual({ probe: 'attempt' })
  })

  it('khóa chống đặt trùng không đổi', () => {
    expect(idempotencyKeyFor('B7E1C2D3-0000-4000-8000-000000000001')).toBe(
      'BMLxNrmNmQtj7qCTSNLpMbWcgN-HsoyhEm4OIgUw4R4',
    )
  })
})

describe('tách miền', () => {
  it('chuỗi niêm phong cho mục đích này không mở được bằng mục đích khác', () => {
    const purposes = ['quote', 'attempt', 'manage-session'] as const
    for (const sealed of purposes) {
      const token = seal(sealed, { probe: sealed })!
      for (const opened of purposes) {
        expect(unseal(opened, token)).toEqual(opened === sealed ? { probe: sealed } : undefined)
      }
    }
  })

  it('cookie lần đặt phòng không là phiên quản lý, kể cả khi đổi tên cookie', () => {
    const booking = valueOf(attemptCookie(attempt()))
    expect(readSession(request(`${MANAGE_COOKIE}=${booking}`))).toEqual({ state: 'invalid' })
    expect(readSession(request(`${ATTEMPT_COOKIE}=${booking}`))).toEqual({ state: 'none' })
  })

  it('phiên quản lý không là cookie lần đặt phòng', () => {
    const value = valueOf(sessionCookie(manage()))
    expect(readAttempt(request(`${ATTEMPT_COOKIE}=${value}`))).toBeUndefined()
  })

  it('hai cookie cùng có mặt: mỗi bên đọc đúng của mình', () => {
    const session = manage()
    const booking = attempt()
    const both = [attemptCookie(booking), sessionCookie(session)]
      .map((cookie) => cookie.split(';')[0])
      .join('; ')
    expect(readSession(request(both))).toEqual({ state: 'ok', session })
    expect(readAttempt(request(both))?.id).toBe(booking.id)
  })

  it('nội dung đúng khóa nhưng sai schema bị từ chối', () => {
    const forged = seal('manage-session', { ...manage(), extra: true })!
    expect(readSession(request(`${MANAGE_COOKIE}=${forged}`))).toEqual({ state: 'invalid' })
  })

  it('khóa hủy khác khóa đặt phòng, ổn định theo phiên và nonce', () => {
    const key = manageCancelKeyFor(TOKEN, 'n'.repeat(22))
    expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(manageCancelKeyFor(TOKEN, 'n'.repeat(22))).toBe(key)
    expect(manageCancelKeyFor(TOKEN, 'm'.repeat(22))).not.toBe(key)
    expect(manageCancelKeyFor(`${TOKEN}x`, 'n'.repeat(22))).not.toBe(key)
    expect(idempotencyKeyFor(TOKEN)).not.toBe(key)
  })

  it('chưa cấu hình bí mật: không niêm phong, không suy khóa', () => {
    vi.stubEnv('BOOKING_ATTEMPT_SECRET', '')
    resetServerConfigForTests()
    expect(seal('manage-session', {})).toBeUndefined()
    expect(manageCancelKeyFor(TOKEN, 'n'.repeat(22))).toBeUndefined()
    expect(() => sessionCookie(manage())).toThrow()
  })
})

describe('vòng đời', () => {
  it('hạn là mốc sớm hơn giữa PMS và 20 phút từ lúc gọi', () => {
    const started = Date.now()
    const far = new Date(started + 3_600_000).toISOString()
    expect(newSession(TOKEN, far, started)?.expiresAt).toBe(started + MAX_SESSION_MS)
    const near = started + 60_000
    expect(newSession(TOKEN, new Date(near).toISOString(), started)?.expiresAt).toBe(near)
    expect(newSession(TOKEN, new Date(started - 1).toISOString(), started)).toBeUndefined()
    expect(newSession(TOKEN, 'không phải thời gian', started)).toBeUndefined()
  })

  it('đúng mốc hết hạn là đã hết', () => {
    const session = manage()
    const cookie = sessionCookie(session).split(';')[0]!
    expect(readSession(request(cookie), session.expiresAt - 1).state).toBe('ok')
    expect(readSession(request(cookie), session.expiresAt).state).toBe('expired')
  })

  it('đổi trạng thái hủy không đổi hạn, viewId hay phiên', () => {
    const session = manage()
    const pending = withCancelUnresolved(session, true)
    expect(pending).toEqual({ ...session, cancel: { ...session.cancel, unresolved: true } })
    const next = withNewCancelAttempt(pending)
    expect(next.cancel.nonce).not.toBe(session.cancel.nonce)
    expect(next.cancel.unresolved).toBe(false)
    expect({ ...next, cancel: session.cancel }).toEqual(session)
  })

  it('cookie của phiên đã hết hạn là cookie xóa', () => {
    const session = manage()
    expect(sessionCookie(session, session.expiresAt)).toContain(`${MANAGE_COOKIE}=; `)
    expect(sessionCookie(session, session.expiresAt)).toContain('Max-Age=0')
  })
})
