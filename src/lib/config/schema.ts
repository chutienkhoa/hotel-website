import { z } from 'zod'
import { LOCALE_CODES, REQUIRED_LOCALES, type AppLocale } from '../../i18n/locales'

/**
 * Cấu hình khởi động của website (FE-01, đặc tả 02 mục 7). Module thuần: không đọc môi trường, không
 * `server-only`, test được độc lập. Việc đọc `process.env` nằm ở `server.ts`.
 *
 * Quy tắc an toàn: mọi thông báo là chuỗi cố định, nêu TÊN biến và QUY TẮC, không bao giờ chứa giá trị
 * đầu vào (có thể là bí mật).
 */

export const CONFIG_VARIABLES = [
  'PMS_ORIGIN',
  'PMS_PUBLIC_SERVICE_KEY',
  'CANONICAL_ORIGIN',
  'ALLOWED_HOSTS',
  'TRUSTED_CLIENT_IP_HEADER',
  'BOOKING_ATTEMPT_SECRET',
  'PMS_CONTENT_CACHE_TTL_SECONDS',
  'TURNSTILE_SITE_KEY',
  'TURNSTILE_SECRET_KEY',
  'PUBLISHED_LOCALES',
  'PMS_LOCALIZATION_VERSION',
] as const

export type ConfigVariable = (typeof CONFIG_VARIABLES)[number]

export type ConfigIssue = { variable: ConfigVariable; rule: string }

export type ServerConfig = {
  /** Origin của PMS, dạng chuẩn `scheme://host[:port]`. */
  pmsOrigin: string
  /** Khóa dịch vụ gửi qua header `X-PMS-Service-Key`. Bí mật, chỉ dùng phía server. */
  pmsServiceKey: string
  /** Origin công khai của website, dùng cho metadata, canonical và sitemap. */
  canonicalOrigin: string
  /** Host được chấp nhận (chữ thường, `host` hoặc `host:port`), luôn gồm host của `CANONICAL_ORIGIN`. */
  allowedHosts: readonly string[]
  /**
   * Tên header (chữ thường) mà reverse proxy tin cậy GHI ĐÈ bằng địa chỉ khách (ADR 032). Vắng: website không
   * đọc địa chỉ khách; chỉ được vắng khi `CANONICAL_ORIGIN` là loopback.
   */
  trustedClientIpHeader?: string
  /**
   * Bí mật của lần đặt phòng (ADR 034): mã hóa cookie, niêm phong báo giá và suy khóa chống trùng. Vắng (chỉ được
   * phép trên loopback): các cửa đặt phòng trả "tạm không nhận".
   */
  bookingAttemptSecret?: string
  /**
   * Thời gian (giây) website tin bản nội dung công bố đã đọc từ PMS mà không hỏi lại (STG-WEB-BUG-03). 0 tắt bộ
   * nhớ nội dung hoàn toàn (kể cả bản cũ khi PMS trả 429). Mặc định 60.
   */
  contentCacheTtlSeconds: number
  /**
   * Cloudflare Turnstile (FE-09 M4). Vắng (chỉ được phép trên loopback): gửi đặt phòng và gửi lời nhắn bị từ chối vì
   * không xác minh được. `testing`: cặp khóa thử công khai của Cloudflare, chỉ được phép trên loopback.
   */
  turnstile?: { siteKey: string; secretKey: string; testing: boolean }
  /**
   * Ngôn ngữ website mời khách chọn (WEB-I18N-01), theo thứ tự của registry. Vắng: chỉ `vi`, `en`. Route của mọi locale
   * vẫn tồn tại; locale chưa công bố chỉ không được mời chọn.
   */
  publishedLocales: readonly AppLocale[]
  /**
   * Hợp đồng nội dung đa ngôn ngữ dùng với PMS (WEB-I18N-01). `1` (mặc định): chỉ hỏi `vi`, `en`, văn bản pháp lý là
   * bản VI. `2`: hỏi đúng ngôn ngữ trang (`localizationVersion=2`), cần PMS đã hỗ trợ.
   */
  pmsLocalizationVersion: 1 | 2
}

export type ParseResult = { ok: true; config: ServerConfig } | { ok: false; issues: ConfigIssue[] }

const RULES = {
  required: 'bắt buộc, không được rỗng',
  origin:
    'phải ở dạng chuẩn scheme://host[:port], không có path, query, hash hay thông tin đăng nhập',
  scheme: 'phải dùng https (http chỉ được phép với localhost, 127.0.0.1 hoặc [::1])',
  keyLength: 'phải có ít nhất 32 ký tự',
  keyVariety: 'phải có ít nhất 8 ký tự khác nhau',
  keyPlaceholder:
    'không được chứa mẫu giữ chỗ (changeme, replace, placeholder, example, your-key, todo, <, >)',
  hostsList: 'phải là danh sách host phân cách bằng dấu phẩy, mỗi mục dạng host hoặc host:port',
  hostsCanonical: 'phải chứa host của CANONICAL_ORIGIN',
  clientIpHeaderName:
    'phải là tên một header riêng do reverse proxy ghi đè (chữ, số, gạch nối, tối đa 64 ký tự; không dùng forwarded, x-forwarded-*, host, cookie, authorization)',
  clientIpHeaderRequired:
    'bắt buộc khi CANONICAL_ORIGIN không phải localhost, 127.0.0.1 hoặc [::1]',
  attemptSecretRequired: 'bắt buộc khi CANONICAL_ORIGIN không phải localhost, 127.0.0.1 hoặc [::1]',
  attemptSecretDistinct: 'phải khác PMS_PUBLIC_SERVICE_KEY',
  cacheTtl: 'phải là số nguyên từ 0 đến 600 (giây); 0 tắt bộ nhớ nội dung',
  turnstileFormat: 'phải là khóa Turnstile: 16 đến 128 ký tự chữ, số, gạch nối hoặc gạch dưới',
  turnstileRequired: 'bắt buộc khi CANONICAL_ORIGIN không phải localhost, 127.0.0.1 hoặc [::1]',
  turnstilePair: 'phải đặt cùng cặp TURNSTILE_SITE_KEY và TURNSTILE_SECRET_KEY',
  turnstileTestKey:
    'không được là khóa thử của Cloudflare khi CANONICAL_ORIGIN không phải localhost, 127.0.0.1 hoặc [::1]',
  turnstileMixed: 'hai khóa Turnstile phải cùng là khóa thật hoặc cùng là khóa thử',
  turnstileDistinct: 'phải khác TURNSTILE_SITE_KEY',
  localizationVersion: 'phải là 1 hoặc 2',
  publishedLocales: `phải là danh sách phân cách bằng dấu phẩy trong ${LOCALE_CODES.join(', ')} và gồm ${REQUIRED_LOCALES.join(', ')}`,
} as const

// Phản chiếu quy tắc của PMS cho PMS_PUBLIC_SERVICE_KEY (hotel-system BE-22, 02-configuration-reference).
const KEY_PLACEHOLDERS = [
  'changeme',
  'replace',
  'placeholder',
  'example',
  'your-key',
  'todo',
  '<',
  '>',
]
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])
// Khóa thử công khai của Cloudflare: `1x00…AA`, `2x00…AB`, `3x00…FF`.
const TURNSTILE_TEST_KEY = /^[123]x0{19,}[A-Z]{2}$/
const TURNSTILE_KEY = /^[A-Za-z0-9_-]{16,128}$/
const HOST_PATTERN = /^(?:[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?|\[[0-9a-f:]+\])(?::\d{1,5})?$/

type OriginCheck = { ok: true; origin: string; host: string } | { ok: false; rule: string }

export function checkOrigin(raw: string): OriginCheck {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, rule: RULES.origin }
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:')
    return { ok: false, rule: RULES.origin }
  // `url.origin` là dạng chuẩn (chữ thường, bỏ cổng mặc định, không path). Khác chuỗi gốc nghĩa là có thừa.
  if (url.origin !== raw) return { ok: false, rule: RULES.origin }
  if (url.protocol === 'http:' && !LOOPBACK_HOSTNAMES.has(url.hostname)) {
    return { ok: false, rule: RULES.scheme }
  }
  return { ok: true, origin: url.origin, host: url.host }
}

const requiredString = z
  .string({ error: RULES.required })
  .trim()
  .min(1, { error: RULES.required, abort: true })

const originSchema = requiredString.superRefine((value, ctx) => {
  const result = checkOrigin(value)
  if (!result.ok) ctx.addIssue({ code: 'custom', message: result.rule })
})

function secretStrength(value: string, ctx: z.RefinementCtx): void {
  if (value.length < 32) ctx.addIssue({ code: 'custom', message: RULES.keyLength })
  if (new Set(value).size < 8) ctx.addIssue({ code: 'custom', message: RULES.keyVariety })
  const lower = value.toLowerCase()
  if (KEY_PLACEHOLDERS.some((placeholder) => lower.includes(placeholder))) {
    ctx.addIssue({ code: 'custom', message: RULES.keyPlaceholder })
  }
}

const keySchema = requiredString.superRefine(secretStrength)

// Tùy chọn: vắng hoặc chỉ khoảng trắng đều là "chưa cấu hình".
const attemptSecretSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)
  .superRefine((value, ctx) => {
    if (value !== undefined) secretStrength(value, ctx)
  })

const hostsSchema = requiredString.superRefine((value, ctx) => {
  const entries = value.split(',').map((entry) => entry.trim().toLowerCase())
  if (entries.some((entry) => !HOST_PATTERN.test(entry))) {
    ctx.addIssue({ code: 'custom', message: RULES.hostsList })
  }
})

const HEADER_NAME = /^[a-z0-9-]{1,64}$/
// Header trình duyệt tự gửi được hoặc proxy, Next.js tự nối thêm: giá trị không chắc là do proxy tin cậy ghi đè.
const SHARED_HEADERS = /^(?:forwarded|host|cookie|authorization|x-forwarded-.*)$/

// Tùy chọn: vắng hoặc chỉ khoảng trắng đều là "chưa cấu hình".
const clientIpHeaderSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim().toLowerCase() || undefined)
  .superRefine((value, ctx) => {
    if (value !== undefined && (!HEADER_NAME.test(value) || SHARED_HEADERS.test(value))) {
      ctx.addIssue({ code: 'custom', message: RULES.clientIpHeaderName })
    }
  })

export const DEFAULT_CONTENT_CACHE_TTL_SECONDS = 60
const MAX_CONTENT_CACHE_TTL_SECONDS = 600

// Tùy chọn: vắng hoặc chỉ khoảng trắng là mặc định; còn lại phải là số nguyên không dấu trong khoảng cho phép.
const cacheTtlSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)
  .superRefine((value, ctx) => {
    if (value === undefined) return
    if (!/^\d{1,3}$/.test(value) || Number(value) > MAX_CONTENT_CACHE_TTL_SECONDS) {
      ctx.addIssue({ code: 'custom', message: RULES.cacheTtl })
    }
  })

// Tùy chọn ở loopback: vắng hoặc chỉ khoảng trắng đều là "chưa cấu hình".
const turnstileKeySchema = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)
  .superRefine((value, ctx) => {
    if (value !== undefined && !TURNSTILE_KEY.test(value)) {
      ctx.addIssue({ code: 'custom', message: RULES.turnstileFormat })
    }
  })

const listOf = (value: string) => value.split(',').map((entry) => entry.trim())

// Tùy chọn: vắng hoặc chỉ khoảng trắng là hai locale đang phục vụ. Phân biệt hoa thường (`zh-CN`).
const publishedLocalesSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)
  .superRefine((value, ctx) => {
    if (value === undefined) return
    const entries: readonly string[] = listOf(value)
    const known: readonly string[] = LOCALE_CODES
    if (
      !entries.every((entry) => known.includes(entry)) ||
      !REQUIRED_LOCALES.every((locale) => entries.includes(locale))
    ) {
      ctx.addIssue({ code: 'custom', message: RULES.publishedLocales })
    }
  })

// Tùy chọn: vắng hoặc chỉ khoảng trắng là hợp đồng cũ.
const localizationVersionSchema = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined)
  .superRefine((value, ctx) => {
    if (value !== undefined && value !== '1' && value !== '2') {
      ctx.addIssue({ code: 'custom', message: RULES.localizationVersion })
    }
  })

const envSchema = z.object({
  PMS_ORIGIN: originSchema,
  PMS_PUBLIC_SERVICE_KEY: keySchema,
  CANONICAL_ORIGIN: originSchema,
  ALLOWED_HOSTS: hostsSchema,
  TRUSTED_CLIENT_IP_HEADER: clientIpHeaderSchema,
  BOOKING_ATTEMPT_SECRET: attemptSecretSchema,
  PMS_CONTENT_CACHE_TTL_SECONDS: cacheTtlSchema,
  TURNSTILE_SITE_KEY: turnstileKeySchema,
  TURNSTILE_SECRET_KEY: turnstileKeySchema,
  PUBLISHED_LOCALES: publishedLocalesSchema,
  PMS_LOCALIZATION_VERSION: localizationVersionSchema,
})

function isConfigVariable(value: unknown): value is ConfigVariable {
  return (CONFIG_VARIABLES as readonly unknown[]).includes(value)
}

export function parseServerConfig(
  input: Readonly<Record<string, string | undefined>>,
): ParseResult {
  // Chỉ đọc các khóa đã biết; không chuyển cả `process.env` vào thông báo.
  const picked = Object.fromEntries(CONFIG_VARIABLES.map((name) => [name, input[name]]))
  const parsed = envSchema.safeParse(picked)

  const issues: ConfigIssue[] = []
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const variable = issue.path[0]
      if (isConfigVariable(variable)) issues.push({ variable, rule: issue.message })
    }
    // Giá trị rỗng sau `trim` ở biến thiếu tạo thêm lỗi trùng; giữ một lỗi cho mỗi cặp biến và quy tắc.
    const unique = new Map(issues.map((i) => [`${i.variable}|${i.rule}`, i]))
    return { ok: false, issues: [...unique.values()] }
  }

  const { PMS_ORIGIN, PMS_PUBLIC_SERVICE_KEY, CANONICAL_ORIGIN, ALLOWED_HOSTS } = parsed.data
  const trustedClientIpHeader = parsed.data.TRUSTED_CLIENT_IP_HEADER
  const pms = checkOrigin(PMS_ORIGIN)
  const canonical = checkOrigin(CANONICAL_ORIGIN)
  const allowedHosts = [
    ...new Set(ALLOWED_HOSTS.split(',').map((entry) => entry.trim().toLowerCase())),
  ]
  // Cả hai đã qua `originSchema` nên chắc chắn hợp lệ; kiểm tra lại để thu hẹp kiểu mà không dùng `!`.
  if (!pms.ok || !canonical.ok) return { ok: false, issues }

  if (!allowedHosts.includes(canonical.host)) {
    issues.push({ variable: 'ALLOWED_HOSTS', rule: RULES.hostsCanonical })
  }
  // Môi trường triển khai luôn đứng sau reverse proxy: thiếu header thì mọi khách chung một bộ đếm của PMS.
  const local = LOOPBACK_HOSTNAMES.has(new URL(canonical.origin).hostname)
  if (!local && trustedClientIpHeader === undefined) {
    issues.push({ variable: 'TRUSTED_CLIENT_IP_HEADER', rule: RULES.clientIpHeaderRequired })
  }
  const bookingAttemptSecret = parsed.data.BOOKING_ATTEMPT_SECRET
  if (!local && bookingAttemptSecret === undefined) {
    issues.push({ variable: 'BOOKING_ATTEMPT_SECRET', rule: RULES.attemptSecretRequired })
  }
  if (bookingAttemptSecret !== undefined && bookingAttemptSecret === PMS_PUBLIC_SERVICE_KEY) {
    issues.push({ variable: 'BOOKING_ATTEMPT_SECRET', rule: RULES.attemptSecretDistinct })
  }
  const turnstile = readTurnstile(
    parsed.data.TURNSTILE_SITE_KEY,
    parsed.data.TURNSTILE_SECRET_KEY,
    local,
    issues,
  )
  if (issues.length > 0) return { ok: false, issues }

  return {
    ok: true,
    config: {
      pmsOrigin: pms.origin,
      pmsServiceKey: PMS_PUBLIC_SERVICE_KEY,
      canonicalOrigin: canonical.origin,
      allowedHosts,
      ...(trustedClientIpHeader === undefined ? {} : { trustedClientIpHeader }),
      ...(bookingAttemptSecret === undefined ? {} : { bookingAttemptSecret }),
      contentCacheTtlSeconds:
        parsed.data.PMS_CONTENT_CACHE_TTL_SECONDS === undefined
          ? DEFAULT_CONTENT_CACHE_TTL_SECONDS
          : Number(parsed.data.PMS_CONTENT_CACHE_TTL_SECONDS),
      ...(turnstile === undefined ? {} : { turnstile }),
      publishedLocales:
        parsed.data.PUBLISHED_LOCALES === undefined
          ? REQUIRED_LOCALES
          : LOCALE_CODES.filter((code) => listOf(parsed.data.PUBLISHED_LOCALES!).includes(code)),
      pmsLocalizationVersion: parsed.data.PMS_LOCALIZATION_VERSION === '2' ? 2 : 1,
    },
  }
}

/** Quy tắc của cặp khóa Turnstile. Ngoài loopback không có đường nào bỏ qua xác minh: thiếu hay khóa thử là lỗi. */
function readTurnstile(
  siteKey: string | undefined,
  secretKey: string | undefined,
  local: boolean,
  issues: ConfigIssue[],
): ServerConfig['turnstile'] {
  const entries = [
    ['TURNSTILE_SITE_KEY', siteKey],
    ['TURNSTILE_SECRET_KEY', secretKey],
  ] as const
  for (const [variable, value] of entries) {
    if (value === undefined) {
      if (!local) issues.push({ variable, rule: RULES.turnstileRequired })
      else if (siteKey !== secretKey) issues.push({ variable, rule: RULES.turnstilePair })
    } else if (!local && TURNSTILE_TEST_KEY.test(value)) {
      issues.push({ variable, rule: RULES.turnstileTestKey })
    }
  }
  if (siteKey === undefined || secretKey === undefined) return undefined
  const testing = TURNSTILE_TEST_KEY.test(secretKey)
  if (testing !== TURNSTILE_TEST_KEY.test(siteKey)) {
    issues.push({ variable: 'TURNSTILE_SECRET_KEY', rule: RULES.turnstileMixed })
  }
  if (siteKey === secretKey) {
    issues.push({ variable: 'TURNSTILE_SECRET_KEY', rule: RULES.turnstileDistinct })
  }
  return { siteKey, secretKey, testing }
}

/** Thông điệp an toàn: tên biến và quy tắc, không có giá trị. */
export function formatConfigIssues(issues: readonly ConfigIssue[]): string {
  return `Cấu hình không hợp lệ: ${issues.map((i) => `${i.variable} (${i.rule})`).join('; ')}`
}
