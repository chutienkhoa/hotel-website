// Siteverify giả cho test tự động (FE-09 M4): chặn đúng lời gọi tới Cloudflare ngay trong tiến trình server, không có
// đường tắt nào trong mã ứng dụng. Token: `fake|<kiểu>|<action>|<số bất kỳ>`.

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

let counter = 0

/** `pass`: đạt một lần · `expired` · `host`: sai hostname · `down` · `network` · `hang` · `badsecret` · `internal` ·
 * `garbage` · kiểu khác: token không hợp lệ. */
export const fakeToken = (kind = 'pass', action = '') =>
  `fake|${kind}|${action}|${(counter += 1)}-${Math.random().toString(36).slice(2)}`

const answer = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const refuse = (code) => answer({ success: false, 'error-codes': [code] })

export function installTurnstileFake({ hostname = () => 'localhost' } = {}) {
  const real = globalThis.fetch
  const used = new Set()
  /** Thân từng lời gọi Siteverify, để kiểm website gửi đúng và đủ những gì. */
  const calls = []
  const fake = async (input, init) => {
    const url = typeof input === 'string' ? input : (input.url ?? input.href)
    if (url !== SITEVERIFY_URL) return real(input, init)
    const body = new URLSearchParams(init?.body)
    calls.push(Object.fromEntries(body))
    const token = body.get('response') ?? ''
    const [, kind, action] = token.split('|')
    switch (kind) {
      case 'pass':
      case 'host': {
        if (used.has(token)) return refuse('timeout-or-duplicate')
        used.add(token)
        return answer({
          success: true,
          'error-codes': [],
          hostname: kind === 'host' ? 'other.example' : hostname(),
          ...(action ? { action } : {}),
        })
      }
      case 'expired':
        return refuse('timeout-or-duplicate')
      case 'badsecret':
        return refuse('invalid-input-secret')
      case 'internal':
        return refuse('internal-error')
      case 'down':
        return answer({}, 503)
      case 'garbage':
        return new Response('<html></html>', { status: 200 })
      case 'network':
        throw new TypeError('fetch failed')
      case 'hang':
        return new Promise((_, reject) => {
          init.signal.addEventListener('abort', () => reject(init.signal.reason))
        })
      default:
        return refuse('invalid-input-response')
    }
  }
  globalThis.fetch = fake
  return {
    calls,
    restore: () => {
      globalThis.fetch = real
    },
  }
}
