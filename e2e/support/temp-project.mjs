// Bản sao tạm của dự án cho các kiểm tra cần BUILD thật, không ghi tệp thử vào cây làm việc.
// Bản sao nằm trong `.boundary-tmp-*` ở gốc repo (đã được .gitignore và bị xóa khi xong). Lý do: Turbopack
// chỉ biên dịch trong "workspace root" và tìm `next` qua node_modules của thư mục chứa nó; bản sao ở ngoài repo
// với node_modules là symlink làm build đối chứng thất bại (đã đo). Bản sao KHÔNG chứa lockfile, nên workspace root
// được xác định là gốc repo.
import { spawnSync, execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

export const root = resolve(import.meta.dirname, '../..')
export const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next')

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

/**
 * Phần DUY NHẤT của `docs/` mà bản build cần: `lib/pms` import JSON Schema canonical từ đây (FE-02).
 * Docker build context của FE-11 phải gồm đúng thư mục này.
 */
export const BUILD_INPUT_FROM_DOCS = join('docs', 'development', 'contracts')

export function gitStatus() {
  return execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })
}

/**
 * Như `.dockerignore` (`**\/*.test.ts`, `**\/*.test.tsx`, `src/test`): bản build production không chứa test. Test của
 * dự án import cả JSON trong `docs/specs`, thứ không thuộc đầu vào build, nên giữ chúng lại làm bước kiểm kiểu của
 * `next build` thất bại (TS2307) dù Docker build không bao giờ thấy các tệp đó.
 */
const isTestOnly = (source) => /\.test\.tsx?$/.test(source) || source === join(root, 'src', 'test')

export function createTempProject() {
  const workdir = mkdtempSync(join(root, '.boundary-tmp-'))
  // Sao chép từng mục cấp cao nhất (không thể cpSync gốc repo vào thư mục con của chính nó).
  for (const entry of readdirSync(root)) {
    if (skip.has(entry) || entry.startsWith('.boundary-tmp-') || entry.startsWith('.env')) continue
    cpSync(join(root, entry), join(workdir, entry), {
      recursive: true,
      filter: (source) => !isTestOnly(source),
    })
  }
  cpSync(join(root, BUILD_INPUT_FROM_DOCS), join(workdir, BUILD_INPUT_FROM_DOCS), {
    recursive: true,
  })
  return workdir
}

/**
 * Bản sao để CHẠY `next start` mà Next không đọc được tệp `.env*` của máy (ví dụ `.env.local`):
 * như `createTempProject`, cộng bản build `.next` đang có (trừ `cache` và `dev`, `next start` không dùng).
 */
export function createRuntimeProject() {
  const workdir = createTempProject()
  const dist = join(root, '.next')
  const unused = new Set([join(dist, 'cache'), join(dist, 'dev')])
  cpSync(dist, join(workdir, '.next'), {
    recursive: true,
    filter: (source) => !unused.has(source),
  })
  return workdir
}

export function writeProjectFile(workdir, relativePath, lines) {
  const target = join(workdir, relativePath)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, `${lines.join('\n')}\n`)
}

export function build(cwd, env = {}) {
  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    cwd,
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH ?? '',
      HOME: process.env.HOME ?? '',
      NEXT_TELEMETRY_DISABLED: '1',
      ...env,
    },
  })
  return { status: result.status, output: `${result.stdout}\n${result.stderr}` }
}
