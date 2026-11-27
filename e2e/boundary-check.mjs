// Kiểm chứng ranh giới server/client bằng BUILD thật (AC-5, TP-70/71).
// Làm việc trên BẢN SAO TẠM của dự án: không ghi tệp vi phạm vào cây làm việc.
// Bản sao nằm trong thư mục `.boundary-tmp-*` ở gốc repo (đã được .gitignore và bị xóa khi xong). Lý do: Turbopack
// chỉ biên dịch trong "workspace root" và tìm `next` qua node_modules của thư mục chứa nó; bản sao ở ngoài repo
// với node_modules là symlink làm build đối chứng thất bại (đã đo). Bản sao KHÔNG chứa lockfile, nên workspace root
// được xác định là gốc repo.
//   1. Build đối chứng (bản sao sạch) phải thành công.
//   2. Thêm một Client Component import module cấu hình server, build phải THẤT BẠI với lỗi `server-only`.
import { spawnSync, execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next')
const skip = new Set([
  'node_modules',
  '.next',
  '.git',
  'docs',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'test-results',
  'playwright-report',
  'coverage',
])

const statusBefore = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })
const workdir = mkdtempSync(join(root, '.boundary-tmp-'))
let failed = false

function fail(message) {
  console.error(`FAIL: ${message}`)
  failed = true
}

function build(cwd) {
  return spawnSync(process.execPath, [nextBin, 'build'], {
    cwd,
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH ?? '',
      HOME: process.env.HOME ?? '',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  })
}

try {
  // Sao chép từng mục cấp cao nhất (không thể cpSync gốc repo vào thư mục con của chính nó).
  for (const entry of readdirSync(root)) {
    if (skip.has(entry) || entry.startsWith('.boundary-tmp-')) continue
    cpSync(join(root, entry), join(workdir, entry), { recursive: true })
  }

  const control = build(workdir)
  console.log(`đối chứng (bản sao sạch): exit=${control.status}`)
  if (control.status !== 0) {
    fail(`build đối chứng phải thành công.\n${control.stdout}\n${control.stderr}`)
  } else {
    const probeDir = join(workdir, 'src', 'app', '[locale]', 'boundary-probe')
    mkdirSync(probeDir, { recursive: true })
    writeFileSync(
      join(probeDir, 'page.tsx'),
      [
        "'use client'",
        "import { getServerConfig } from '@/lib/config/server'",
        'export default function Probe() {',
        '  return <p>{String(Boolean(getServerConfig))}</p>',
        '}',
        '',
      ].join('\n'),
    )
    const violation = build(workdir)
    const output = `${violation.stdout}\n${violation.stderr}`
    console.log(`vi phạm ranh giới (Client Component import server.ts): exit=${violation.status}`)
    if (violation.status === 0)
      fail('build phải THẤT BẠI khi Client Component import module server-only')
    else if (!/server-only|Client Component/i.test(output))
      fail(`lỗi không nhắc server-only hay Client Component.\n${output}`)
    else console.log('lỗi build nêu đúng ranh giới server-only')
  }
} finally {
  rmSync(workdir, { recursive: true, force: true })
}

const statusAfter = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })
if (statusBefore !== statusAfter) fail('cây làm việc thay đổi sau khi chạy test ranh giới')
console.log(
  `bản sao tạm đã xóa: ${!existsSync(workdir)}; cây làm việc không đổi: ${statusBefore === statusAfter}`,
)

process.exit(failed ? 1 : 0)
