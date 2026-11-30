// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

// TP-F2-80: một ranh giới tích hợp duy nhất (quét mã nguồn; build thật kiểm ở e2e/boundary-check.mjs).

const root = process.cwd()

function sources(directory: string): { path: string; text: string }[] {
  return readdirSync(join(root, directory)).flatMap((name) => {
    const full = join(root, directory, name)
    const path = relative(root, full)
    if (statSync(full).isDirectory()) return sources(path)
    return /\.(ts|tsx|mjs)$/.test(name) ? [{ path, text: readFileSync(full, 'utf8') }] : []
  })
}

const application = sources('src').filter((file) => !/\.test\.tsx?$/.test(file.path))
const integration = application.filter((file) => file.path.startsWith('src/lib/pms/'))
const outside = application.filter(
  (file) => !file.path.startsWith('src/lib/pms/') && !file.path.startsWith('src/lib/config/'),
)

const offenders = (files: typeof application, pattern: RegExp) =>
  files.filter((file) => pattern.test(file.text)).map((file) => file.path)

describe('ranh giới lib/pms', () => {
  it('ngoài lib/pms và lib/config không mã nào dùng địa chỉ, khóa hay đường dẫn PMS', () => {
    expect(
      offenders(
        outside,
        /pmsOrigin|pmsServiceKey|PMS_ORIGIN|PMS_PUBLIC_SERVICE_KEY|api\/public\/v1|X-PMS-Service-Key/,
      ),
    ).toEqual([])
  })

  it('trong lib/pms chỉ transport/send.ts gọi fetch', () => {
    expect(offenders(integration, /\bfetch\(/)).toEqual(['src/lib/pms/transport/send.ts'])
  })

  it('khóa dịch vụ chỉ được đọc ở config.ts và đặt header ở transport', () => {
    expect(offenders(integration, /pmsServiceKey/)).toEqual(['src/lib/pms/config.ts'])
    expect(offenders(integration, /'X-PMS-Service-Key'/)).toEqual([
      'src/lib/pms/transport/headers.ts',
    ])
  })

  it('mọi tệp lib/pms đều import server-only', () => {
    expect(integration.length).toBeGreaterThan(30)
    expect(
      integration.filter((file) => !/^import 'server-only'$/m.test(file.text)).map((f) => f.path),
    ).toEqual([])
  })

  it('mã ứng dụng không import mock hay thư mục e2e (TP-F2-87)', () => {
    expect(offenders(application, /from ['"][^'"]*(e2e\/|mock-pms)/)).toEqual([])
  })

  it('lib/pms không có tự retry hay thời lượng cache', () => {
    expect(
      offenders(integration, /revalidate:|next:\s*\{|['"]use cache['"]|unstable_cache/),
    ).toEqual([])
  })
})
