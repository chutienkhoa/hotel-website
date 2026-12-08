import { describe, expect, it } from 'vitest'
import { CONFIG_VARIABLES, checkOrigin, formatConfigIssues, parseServerConfig } from './schema'

// Khóa tổng hợp cho test, không phải khóa thật của PMS.
const KEY = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0'

const ATTEMPT_SECRET = 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET'

const SITE_KEY = '0x4AAAAAAA-site-key-0001'
const TURNSTILE_SECRET = '0x4AAAAAAA-secret-key-Hq2Mx8Ln4Rc9'

const valid = {
  PMS_ORIGIN: 'https://pms.test.invalid',
  PMS_PUBLIC_SERVICE_KEY: KEY,
  CANONICAL_ORIGIN: 'https://hotel.test.invalid',
  ALLOWED_HOSTS: 'hotel.test.invalid',
  TRUSTED_CLIENT_IP_HEADER: 'x-client-ip',
  BOOKING_ATTEMPT_SECRET: ATTEMPT_SECRET,
  TURNSTILE_SITE_KEY: SITE_KEY,
  TURNSTILE_SECRET_KEY: TURNSTILE_SECRET,
}

function issuesOf(input: Record<string, string | undefined>) {
  const result = parseServerConfig(input)
  if (result.ok) throw new Error('Mong đợi cấu hình bị từ chối')
  return result.issues
}

describe('parseServerConfig: cấu hình hợp lệ', () => {
  it('trả cấu hình đã chuẩn hóa', () => {
    const result = parseServerConfig({
      ...valid,
      ALLOWED_HOSTS: ' Hotel.Test.Invalid , www.test.invalid ',
    })
    expect(result).toEqual({
      ok: true,
      config: {
        pmsOrigin: 'https://pms.test.invalid',
        pmsServiceKey: KEY,
        canonicalOrigin: 'https://hotel.test.invalid',
        allowedHosts: ['hotel.test.invalid', 'www.test.invalid'],
        trustedClientIpHeader: 'x-client-ip',
        bookingAttemptSecret: ATTEMPT_SECRET,
        contentCacheTtlSeconds: 60,
        turnstile: { siteKey: SITE_KEY, secretKey: TURNSTILE_SECRET, testing: false },
        publishedLocales: ['vi', 'en'],
        pmsLocalizationVersion: 1,
      },
    })
  })

  it('chấp nhận http với localhost, 127.0.0.1 và [::1] (có cổng)', () => {
    for (const origin of ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000']) {
      const host = new URL(origin).host
      const result = parseServerConfig({
        ...valid,
        PMS_ORIGIN: origin,
        CANONICAL_ORIGIN: origin,
        ALLOWED_HOSTS: host,
      })
      expect(result.ok, origin).toBe(true)
    }
  })

  it('chỉ đọc các biến đã biết, bỏ qua biến khác', () => {
    const result = parseServerConfig({ ...valid, UNRELATED: 'x' })
    expect(result.ok).toBe(true)
  })
})

// Biến tùy chọn có mặc định: thiếu hoặc rỗng không phải lỗi (xem 'bộ nhớ nội dung' bên dưới).
const OPTIONAL: readonly string[] = [
  'PMS_CONTENT_CACHE_TTL_SECONDS',
  'PUBLISHED_LOCALES',
  'PMS_LOCALIZATION_VERSION',
]
const REQUIRED_VARIABLES = CONFIG_VARIABLES.filter((name) => !OPTIONAL.includes(name))

describe('parseServerConfig: biến thiếu hoặc rỗng', () => {
  it.each(REQUIRED_VARIABLES)('thiếu %s thì nêu đúng tên biến đó', (name) => {
    const input: Record<string, string | undefined> = { ...valid }
    delete input[name]
    expect(issuesOf(input).map((i) => i.variable)).toEqual([name])
  })

  it.each(REQUIRED_VARIABLES)('%s chỉ gồm khoảng trắng bị coi là thiếu', (name) => {
    expect(issuesOf({ ...valid, [name]: '   ' }).map((i) => i.variable)).toEqual([name])
  })

  it('nhiều lỗi cùng lúc được báo gộp, không dừng ở lỗi đầu', () => {
    // Việc "bắt buộc" của header chỉ xét được khi biết CANONICAL_ORIGIN, nên ở đây đưa vào một tên không hợp lệ.
    // Bí mật đặt phòng cũng vậy: đưa vào một giá trị chỉ phạm một quy tắc.
    expect(
      issuesOf({
        TRUSTED_CLIENT_IP_HEADER: 'forwarded',
        BOOKING_ATTEMPT_SECRET: `${ATTEMPT_SECRET}-changeme`,
        PMS_CONTENT_CACHE_TTL_SECONDS: '601',
        TURNSTILE_SITE_KEY: 'bad key',
        TURNSTILE_SECRET_KEY: 'bad key',
        PUBLISHED_LOCALES: 'vi',
        PMS_LOCALIZATION_VERSION: '3',
      })
        .map((i) => i.variable)
        .sort(),
    ).toEqual([...CONFIG_VARIABLES].sort())
  })
})

describe('bộ nhớ nội dung (PMS_CONTENT_CACHE_TTL_SECONDS)', () => {
  const ttl = (value: string | undefined) => {
    const result = parseServerConfig({ ...valid, PMS_CONTENT_CACHE_TTL_SECONDS: value })
    return result.ok ? result.config.contentCacheTtlSeconds : result.issues.map((i) => i.variable)
  }

  it.each([undefined, '', '   '])('vắng (%j) thì mặc định 60 giây', (value) => {
    expect(ttl(value)).toBe(60)
  })

  it.each([
    ['0', 0],
    ['30', 30],
    [' 120 ', 120],
    ['600', 600],
  ])('nhận %j', (value, expected) => {
    expect(ttl(value)).toBe(expected)
  })

  it.each(['601', '-1', '1.5', '1e2', 'abc', '60s', '0600x', '1000'])('từ chối %j', (value) => {
    expect(ttl(value)).toEqual(['PMS_CONTENT_CACHE_TTL_SECONDS'])
  })
})

describe('origin (PMS_ORIGIN và CANONICAL_ORIGIN)', () => {
  it.each([
    ['có path', 'https://hotel.test.invalid/vi'],
    ['có dấu gạch chéo cuối', 'https://hotel.test.invalid/'],
    ['có query', 'https://hotel.test.invalid?x=1'],
    ['có hash', 'https://hotel.test.invalid#x'],
    ['có thông tin đăng nhập', 'https://user:pass@hotel.test.invalid'],
    ['scheme lạ', 'ftp://hotel.test.invalid'],
    ['không phải URL', 'hotel.test.invalid'],
    ['chữ hoa trong host', 'https://Hotel.Test.Invalid'],
    ['cổng mặc định viết rõ', 'https://hotel.test.invalid:443'],
  ])('từ chối origin %s', (_label, origin) => {
    expect(checkOrigin(origin).ok).toBe(false)
    expect(issuesOf({ ...valid, CANONICAL_ORIGIN: origin }).map((i) => i.variable)).toContain(
      'CANONICAL_ORIGIN',
    )
  })

  it('từ chối http với host công khai, kể cả tên giống localhost', () => {
    for (const origin of ['http://hotel.test.invalid', 'http://localhost.test.invalid']) {
      const check = checkOrigin(origin)
      expect(check.ok, origin).toBe(false)
    }
  })

  it('PMS_ORIGIN cũng áp dụng cùng quy tắc', () => {
    expect(
      issuesOf({ ...valid, PMS_ORIGIN: 'http://pms.test.invalid' }).map((i) => i.variable),
    ).toEqual(['PMS_ORIGIN'])
  })
})

describe('PMS_PUBLIC_SERVICE_KEY', () => {
  it('từ chối khóa ngắn hơn 32 ký tự', () => {
    const issues = issuesOf({ ...valid, PMS_PUBLIC_SERVICE_KEY: 'kqzv7-Wm3Xn9' })
    expect(issues.every((i) => i.variable === 'PMS_PUBLIC_SERVICE_KEY')).toBe(true)
    expect(issues.some((i) => i.rule.includes('32'))).toBe(true)
  })

  it('từ chối khóa dài nhưng ít hơn 8 ký tự khác nhau', () => {
    const issues = issuesOf({ ...valid, PMS_PUBLIC_SERVICE_KEY: 'ab'.repeat(20) })
    expect(issues.some((i) => i.rule.includes('8 ký tự khác nhau'))).toBe(true)
  })

  it.each(['changeme', 'replace', 'placeholder', 'example', 'your-key', 'todo', '<', '>'])(
    'từ chối khóa chứa mẫu giữ chỗ %s (không phân biệt hoa thường)',
    (token) => {
      const key = `${KEY}-${token.toUpperCase()}`
      const issues = issuesOf({ ...valid, PMS_PUBLIC_SERVICE_KEY: key })
      expect(issues.some((i) => i.rule.includes('mẫu giữ chỗ'))).toBe(true)
    },
  )
})

describe('ALLOWED_HOSTS', () => {
  it.each([
    ['có scheme', 'https://hotel.test.invalid'],
    ['có path', 'hotel.test.invalid/vi'],
    ['có mục rỗng', 'hotel.test.invalid,,www.test.invalid'],
    ['có ký tự lạ', 'hotel_test.invalid'],
  ])('từ chối danh sách %s', (_label, hosts) => {
    expect(issuesOf({ ...valid, ALLOWED_HOSTS: hosts }).map((i) => i.variable)).toEqual([
      'ALLOWED_HOSTS',
    ])
  })

  it('từ chối danh sách không chứa host của CANONICAL_ORIGIN', () => {
    const issues = issuesOf({ ...valid, ALLOWED_HOSTS: 'other.test.invalid' })
    expect(issues).toEqual([
      { variable: 'ALLOWED_HOSTS', rule: expect.stringContaining('CANONICAL_ORIGIN') },
    ])
  })

  it('so khớp host kèm cổng', () => {
    const origin = 'https://hotel.test.invalid:8443'
    expect(
      parseServerConfig({
        ...valid,
        CANONICAL_ORIGIN: origin,
        ALLOWED_HOSTS: 'hotel.test.invalid:8443',
      }).ok,
    ).toBe(true)
    expect(
      parseServerConfig({ ...valid, CANONICAL_ORIGIN: origin, ALLOWED_HOSTS: 'hotel.test.invalid' })
        .ok,
    ).toBe(false)
  })
})

describe('không rò giá trị đầu vào', () => {
  it('thông điệp và issues không chứa giá trị đã nhập, kể cả bí mật', () => {
    const secretish = 'SENTINEL-LEAK-5f3a9c'
    const bad = {
      PMS_ORIGIN: `https://${secretish}.test.invalid/path-${secretish}?token=${secretish}`,
      PMS_PUBLIC_SERVICE_KEY: `short-${secretish}`,
      CANONICAL_ORIGIN: `ftp://${secretish}.test.invalid`,
      ALLOWED_HOSTS: `https://${secretish}.test.invalid/${secretish}`,
      TRUSTED_CLIENT_IP_HEADER: `bad header ${secretish}`,
      BOOKING_ATTEMPT_SECRET: `short-${secretish}`,
      PMS_CONTENT_CACHE_TTL_SECONDS: `${secretish}`,
      TURNSTILE_SITE_KEY: `bad ${secretish}`,
      TURNSTILE_SECRET_KEY: `bad ${secretish}`,
      PUBLISHED_LOCALES: `${secretish}`,
      PMS_LOCALIZATION_VERSION: `${secretish}`,
    }
    const issues = issuesOf(bad)
    const text = `${formatConfigIssues(issues)} ${JSON.stringify(issues)}`
    expect(issues.length).toBeGreaterThanOrEqual(4)
    expect(text).not.toContain(secretish)
    expect(text).not.toContain('token=')
    for (const name of CONFIG_VARIABLES) expect(text).toContain(name)
  })
})

describe('PUBLISHED_LOCALES (WEB-I18N-01)', () => {
  const published = (value: string | undefined) => {
    const result = parseServerConfig({ ...valid, PUBLISHED_LOCALES: value })
    return result.ok ? result.config.publishedLocales : undefined
  }

  it('vắng hoặc rỗng thì chỉ công bố vi và en', () => {
    expect(published(undefined)).toEqual(['vi', 'en'])
    expect(published('  ')).toEqual(['vi', 'en'])
  })

  it('nhận đủ năm locale, trả theo thứ tự của registry và bỏ mục lặp', () => {
    expect(published(' ko, zh-CN ,en,vi,ja,ko ')).toEqual(['vi', 'en', 'ja', 'zh-CN', 'ko'])
  })

  it.each(['ja', 'vi,ja', 'vi,en,zh-cn', 'vi,en,fr', 'vi,en,'])('từ chối "%s"', (value) => {
    expect(issuesOf({ ...valid, PUBLISHED_LOCALES: value }).map((i) => i.variable)).toEqual([
      'PUBLISHED_LOCALES',
    ])
  })
})

describe('PMS_LOCALIZATION_VERSION (WEB-I18N-01)', () => {
  const version = (value: string | undefined) => {
    const result = parseServerConfig({ ...valid, PMS_LOCALIZATION_VERSION: value })
    return result.ok ? result.config.pmsLocalizationVersion : undefined
  }

  it('vắng hoặc rỗng là hợp đồng cũ', () => {
    expect([undefined, ' ', '1', ' 2 '].map(version)).toEqual([1, 1, 1, 2])
  })

  it.each(['0', '3', 'v2', '2.0'])('từ chối "%s"', (value) => {
    expect(issuesOf({ ...valid, PMS_LOCALIZATION_VERSION: value }).map((i) => i.variable)).toEqual([
      'PMS_LOCALIZATION_VERSION',
    ])
  })
})

describe('TRUSTED_CLIENT_IP_HEADER (ADR 032)', () => {
  const rule = (input: Record<string, string | undefined>) =>
    issuesOf(input).filter((issue) => issue.variable === 'TRUSTED_CLIENT_IP_HEADER')

  it('chuẩn hóa chữ thường và bỏ khoảng trắng', () => {
    const result = parseServerConfig({ ...valid, TRUSTED_CLIENT_IP_HEADER: ' X-Client-IP ' })
    expect(result.ok && result.config.trustedClientIpHeader).toBe('x-client-ip')
  })

  it.each([undefined, '', '   '])('ngoài loopback mà vắng (%j) thì từ chối', (value) => {
    expect(rule({ ...valid, TRUSTED_CLIENT_IP_HEADER: value })).toEqual([
      {
        variable: 'TRUSTED_CLIENT_IP_HEADER',
        rule: expect.stringContaining('bắt buộc khi CANONICAL_ORIGIN'),
      },
    ])
  })

  it.each(['http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000'])(
    'cục bộ %s được để trống, không có trường header',
    (origin) => {
      const result = parseServerConfig({
        ...valid,
        CANONICAL_ORIGIN: origin,
        ALLOWED_HOSTS: new URL(origin).host,
        TRUSTED_CLIENT_IP_HEADER: '',
      })
      expect(result.ok).toBe(true)
      expect(result.ok && 'trustedClientIpHeader' in result.config).toBe(false)
    },
  )

  it.each([
    'x-forwarded-for',
    'X-Forwarded-For',
    'forwarded',
    'x-forwarded-host',
    'host',
    'cookie',
    'authorization',
    'x client ip',
    'x-client-ip:1',
    'x'.repeat(65),
  ])('không nhận tên header %s', (value) => {
    expect(rule({ ...valid, TRUSTED_CLIENT_IP_HEADER: value })).toHaveLength(1)
  })

  it('thiếu cả header lẫn host canonical: báo gộp hai lỗi', () => {
    expect(
      issuesOf({ ...valid, ALLOWED_HOSTS: 'other.test.invalid', TRUSTED_CLIENT_IP_HEADER: '' }).map(
        (issue) => issue.variable,
      ),
    ).toEqual(['ALLOWED_HOSTS', 'TRUSTED_CLIENT_IP_HEADER'])
  })
})

describe('BOOKING_ATTEMPT_SECRET (ADR 034)', () => {
  const rules = (input: Record<string, string | undefined>) =>
    issuesOf(input)
      .filter((issue) => issue.variable === 'BOOKING_ATTEMPT_SECRET')
      .map((issue) => issue.rule)

  it.each([undefined, '', '   '])('ngoài loopback mà vắng (%j) thì từ chối', (value) => {
    expect(rules({ ...valid, BOOKING_ATTEMPT_SECRET: value })).toEqual([
      expect.stringContaining('bắt buộc khi CANONICAL_ORIGIN'),
    ])
  })

  it('cục bộ được để trống: không có trường bí mật', () => {
    const result = parseServerConfig({
      ...valid,
      CANONICAL_ORIGIN: 'http://localhost:3000',
      ALLOWED_HOSTS: 'localhost:3000',
      BOOKING_ATTEMPT_SECRET: '',
    })
    expect(result.ok).toBe(true)
    expect(result.ok && 'bookingAttemptSecret' in result.config).toBe(false)
  })

  it.each([
    ['ngắn', 'Ab3-short'],
    ['ít ký tự khác nhau', 'abab'.repeat(12)],
    ['mẫu giữ chỗ', `${ATTEMPT_SECRET}-changeme`],
    ['trùng khóa dịch vụ PMS', KEY],
  ])('từ chối giá trị %s, kể cả khi chạy cục bộ; không lộ giá trị', (_label, value) => {
    const input = {
      ...valid,
      CANONICAL_ORIGIN: 'http://localhost:3000',
      ALLOWED_HOSTS: 'localhost:3000',
      BOOKING_ATTEMPT_SECRET: value,
    }
    expect(rules(input).length).toBeGreaterThan(0)
    expect(JSON.stringify(issuesOf(input))).not.toContain(value)
  })
})

describe('Turnstile (FE-09 M4)', () => {
  const TEST_SITE = '1x00000000000000000000AA'
  const TEST_SECRET = '1x0000000000000000000000000000000AA'
  const local = {
    ...valid,
    CANONICAL_ORIGIN: 'http://localhost:3000',
    ALLOWED_HOSTS: 'localhost:3000',
  }
  const without = { TURNSTILE_SITE_KEY: undefined, TURNSTILE_SECRET_KEY: undefined }

  it('ngoài loopback: thiếu khóa là lỗi, không có đường bỏ qua', () => {
    expect(issuesOf({ ...valid, ...without }).map((i) => i.variable)).toEqual([
      'TURNSTILE_SITE_KEY',
      'TURNSTILE_SECRET_KEY',
    ])
  })

  it.each([
    ['1x00000000000000000000AA', '1x0000000000000000000000000000000AA'],
    ['2x00000000000000000000AB', '2x0000000000000000000000000000000AA'],
    ['3x00000000000000000000FF', '3x0000000000000000000000000000000AA'],
  ])('ngoài loopback: khóa thử %s bị từ chối', (site, secret) => {
    const issues = issuesOf({
      ...valid,
      TURNSTILE_SITE_KEY: site,
      TURNSTILE_SECRET_KEY: secret,
    })
    expect(issues.map((i) => i.variable)).toEqual(['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'])
  })

  it('loopback: để trống thì không có trường; khóa thử được đánh dấu', () => {
    const empty = parseServerConfig({ ...local, ...without })
    expect(empty.ok && empty.config.turnstile).toBeUndefined()
    const testing = parseServerConfig({
      ...local,
      TURNSTILE_SITE_KEY: TEST_SITE,
      TURNSTILE_SECRET_KEY: TEST_SECRET,
    })
    expect(testing.ok && testing.config.turnstile?.testing).toBe(true)
  })

  it('chỉ một khóa, trộn khóa thử với khóa thật, hoặc hai giá trị trùng: lỗi', () => {
    expect(issuesOf({ ...local, TURNSTILE_SECRET_KEY: undefined }).map((i) => i.variable)).toEqual([
      'TURNSTILE_SECRET_KEY',
    ])
    expect(issuesOf({ ...local, TURNSTILE_SITE_KEY: TEST_SITE }).map((i) => i.variable)).toEqual([
      'TURNSTILE_SECRET_KEY',
    ])
    expect(issuesOf({ ...local, TURNSTILE_SECRET_KEY: SITE_KEY }).map((i) => i.variable)).toEqual([
      'TURNSTILE_SECRET_KEY',
    ])
  })
})
