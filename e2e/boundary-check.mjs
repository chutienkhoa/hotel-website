// Kiểm chứng ranh giới server/client bằng BUILD thật (FE-01 AC-5, TP-70/71; FE-02 AC-F2-02, TP-F2-81).
// Làm việc trên BẢN SAO TẠM của dự án (xem support/temp-project.mjs): không ghi tệp vi phạm vào cây làm việc.
//   1. Build đối chứng (bản sao sạch, gồm docs/development/contracts) phải thành công.
//   2. Server Component import `@/lib/pms`, build phải thành công (đối chứng dương cho 3 và 4).
//   3. Client Component import module cấu hình server, build phải THẤT BẠI với lỗi `server-only`.
//   4. Client Component import `@/lib/pms`, build phải THẤT BẠI với lỗi `server-only`.
//   5. Client Component import thẳng một operation bên trong `lib/pms`, build phải THẤT BẠI.
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { build, createTempProject, gitStatus, writeProjectFile } from './support/temp-project.mjs'

const statusBefore = gitStatus()
const workdir = createTempProject()
const probe = join('src', 'app', '[locale]', 'boundary-probe')
let failed = false

function fail(message) {
  console.error(`FAIL: ${message}`)
  failed = true
}

function buildWithProbe(lines) {
  rmSync(join(workdir, probe), { recursive: true, force: true })
  writeProjectFile(workdir, join(probe, 'page.tsx'), lines)
  return build(workdir)
}

function clientPage(importLine, usedName) {
  return [
    "'use client'",
    importLine,
    'export default function Probe() {',
    `  return <p>{String(Boolean(${usedName}))}</p>`,
    '}',
  ]
}

const VIOLATIONS = [
  [
    'Client Component import server.ts',
    "import { getServerConfig } from '@/lib/config/server'",
    'getServerConfig',
    'lib/config/server',
  ],
  [
    'Client Component import @/lib/pms',
    "import { getSiteConfig } from '@/lib/pms'",
    'getSiteConfig',
    'lib/pms',
  ],
  [
    'Client Component import ngữ cảnh địa chỉ khách',
    "import { pagePmsContext } from '@/lib/request/pms-context'",
    'pagePmsContext',
    'lib/request',
  ],
  [
    'Client Component import thân cửa báo giá',
    "import { handleQuote } from '@/features/booking/quote'",
    'handleQuote',
    'features/booking',
  ],
  [
    'Client Component import cửa gửi đặt phòng',
    "import { handleSubmit } from '@/features/booking/submit'",
    'handleSubmit',
    'features/booking',
  ],
  [
    'Client Component import mật mã của lần đặt phòng',
    "import { idempotencyKeyFor } from '@/features/booking/seal'",
    'idempotencyKeyFor',
    'features/booking',
  ],
  [
    'Client Component import phiên quản lý đặt phòng',
    "import { sessionCookie } from '@/features/manage-booking/session'",
    'sessionCookie',
    'features/manage-booking',
  ],
  [
    'Client Component import cửa đổi liên kết',
    "import { handleExchange } from '@/features/manage-booking/exchange'",
    'handleExchange',
    'features/manage-booking',
  ],
  [
    'Client Component import thẳng operation của lib/pms',
    "import { createQuote } from '@/lib/pms/operations/quote'",
    'createQuote',
    'lib/pms',
  ],
]

try {
  const control = build(workdir)
  console.log(`đối chứng (bản sao sạch): exit=${control.status}`)
  if (control.status !== 0) {
    fail(`build đối chứng phải thành công.\n${control.output}`)
  } else {
    const server = buildWithProbe([
      "import { getSiteConfig } from '@/lib/pms'",
      "export const dynamic = 'force-dynamic'",
      'export default function Probe() {',
      '  return <p>{String(Boolean(getSiteConfig))}</p>',
      '}',
    ])
    console.log(`đối chứng dương (Server Component import @/lib/pms): exit=${server.status}`)
    if (server.status !== 0) fail(`Server Component phải import được lib/pms.\n${server.output}`)

    for (const [name, importLine, usedName, module] of VIOLATIONS) {
      const violation = buildWithProbe(clientPage(importLine, usedName))
      console.log(`vi phạm ranh giới (${name}): exit=${violation.status}`)
      if (violation.status === 0) {
        fail(`build phải THẤT BẠI: ${name}`)
      } else if (!/server-only/i.test(violation.output) || !violation.output.includes(module)) {
        fail(`lỗi phải nêu server-only và ${module}.\n${violation.output}`)
      } else if (/Can't resolve '[./]*docs\//.test(violation.output)) {
        fail(`build thất bại vì thiếu hợp đồng, không phải vì ranh giới.\n${violation.output}`)
      } else {
        console.log('  lỗi build nêu đúng ranh giới server-only')
      }
    }
  }
} finally {
  rmSync(workdir, { recursive: true, force: true })
}

const statusAfter = gitStatus()
if (statusBefore !== statusAfter) fail('cây làm việc thay đổi sau khi chạy test ranh giới')
console.log(
  `bản sao tạm đã xóa: ${!existsSync(workdir)}; cây làm việc không đổi: ${statusBefore === statusAfter}`,
)

process.exit(failed ? 1 : 0)
