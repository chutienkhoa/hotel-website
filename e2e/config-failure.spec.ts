import { spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { VALID_CONFIG_ENV } from './support/env'

// Chạy TIẾN TRÌNH THẬT `next start` (trên bản build do webServer của Playwright vừa tạo) với cấu hình sai,
// để kiểm chứng hành vi khởi động thay vì giả định instrumentation.ts bảo đảm fail-fast.
// Tiến trình chạy trong bản sao tạm KHÔNG có tệp `.env*`: nếu chạy ở gốc repo, Next tự nạp `.env.local`
// của máy và điền lại đúng biến mà ca kiểm thử cố ý bỏ thiếu.

let runtimeDir: string

const nextBin = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')
const SENTINEL = 'SENTINEL-CFG-8c41e7'

type Outcome = { exitCode: number | null; output: string; timedOut: boolean }

async function startWith(
  env: Record<string, string>,
  port: number,
  waitMs: number,
): Promise<Outcome> {
  const child = spawn(process.execPath, [nextBin, 'start', '--port', String(port)], {
    cwd: runtimeDir,
    // Môi trường tối thiểu, KHÔNG kế thừa biến cấu hình của tiến trình cha.
    env: {
      PATH: process.env.PATH ?? '',
      HOME: process.env.HOME ?? '',
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      ...env,
    },
  })
  let output = ''
  child.stdout.on('data', (chunk) => (output += String(chunk)))
  child.stderr.on('data', (chunk) => (output += String(chunk)))

  return await new Promise<Outcome>((resolve) => {
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, waitMs)
    child.on('exit', (exitCode) => {
      clearTimeout(timer)
      resolve({ exitCode, output, timedOut })
    })
  })
}

const cases: Array<{ name: string; env: Record<string, string | undefined>; variables: string[] }> =
  [
    {
      name: 'thiếu PMS_ORIGIN',
      env: { ...VALID_CONFIG_ENV, PMS_ORIGIN: undefined },
      variables: ['PMS_ORIGIN'],
    },
    {
      name: 'PMS_ORIGIN có path và query',
      env: {
        ...VALID_CONFIG_ENV,
        PMS_ORIGIN: `https://${SENTINEL}.test.invalid/path?token=${SENTINEL}`,
      },
      variables: ['PMS_ORIGIN'],
    },
    {
      name: 'CANONICAL_ORIGIN dùng http với host công khai',
      env: { ...VALID_CONFIG_ENV, CANONICAL_ORIGIN: `http://${SENTINEL}.test.invalid` },
      variables: ['CANONICAL_ORIGIN'],
    },
    {
      name: 'website sau proxy thiếu TRUSTED_CLIENT_IP_HEADER',
      env: {
        ...VALID_CONFIG_ENV,
        CANONICAL_ORIGIN: `https://${SENTINEL}.test.invalid`.toLowerCase(),
        ALLOWED_HOSTS: `${SENTINEL}.test.invalid`,
        TRUSTED_CLIENT_IP_HEADER: undefined,
      },
      variables: ['TRUSTED_CLIENT_IP_HEADER'],
    },
    {
      name: 'website ngoài localhost thiếu BOOKING_ATTEMPT_SECRET',
      env: {
        ...VALID_CONFIG_ENV,
        CANONICAL_ORIGIN: `https://${SENTINEL}.test.invalid`.toLowerCase(),
        ALLOWED_HOSTS: `${SENTINEL}.test.invalid`,
        BOOKING_ATTEMPT_SECRET: undefined,
      },
      variables: ['BOOKING_ATTEMPT_SECRET'],
    },
    {
      name: 'website ngoài localhost thiếu khóa Turnstile',
      env: {
        ...VALID_CONFIG_ENV,
        CANONICAL_ORIGIN: `https://${SENTINEL}.test.invalid`.toLowerCase(),
        ALLOWED_HOSTS: `${SENTINEL}.test.invalid`,
        TURNSTILE_SITE_KEY: undefined,
        TURNSTILE_SECRET_KEY: undefined,
      },
      variables: ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'],
    },
    {
      name: 'website ngoài localhost dùng khóa thử Turnstile',
      env: {
        ...VALID_CONFIG_ENV,
        CANONICAL_ORIGIN: `https://${SENTINEL}.test.invalid`.toLowerCase(),
        ALLOWED_HOSTS: `${SENTINEL}.test.invalid`,
        TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
        TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
      },
      variables: ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'],
    },
    {
      name: 'TRUSTED_CLIENT_IP_HEADER là header trình duyệt tự gửi được',
      env: { ...VALID_CONFIG_ENV, TRUSTED_CLIENT_IP_HEADER: 'x-forwarded-for' },
      variables: ['TRUSTED_CLIENT_IP_HEADER'],
    },
    {
      name: 'PMS_PUBLIC_SERVICE_KEY quá ngắn',
      env: { ...VALID_CONFIG_ENV, PMS_PUBLIC_SERVICE_KEY: `short-${SENTINEL}` },
      variables: ['PMS_PUBLIC_SERVICE_KEY'],
    },
    {
      name: 'PMS_PUBLIC_SERVICE_KEY chứa mẫu giữ chỗ',
      env: {
        ...VALID_CONFIG_ENV,
        PMS_PUBLIC_SERVICE_KEY: `${VALID_CONFIG_ENV.PMS_PUBLIC_SERVICE_KEY}-CHANGEME-${SENTINEL}`,
      },
      variables: ['PMS_PUBLIC_SERVICE_KEY'],
    },
    {
      name: 'ALLOWED_HOSTS không chứa host canonical',
      env: { ...VALID_CONFIG_ENV, ALLOWED_HOSTS: `${SENTINEL}.test.invalid` },
      variables: ['ALLOWED_HOSTS'],
    },
    {
      name: 'không có biến nào',
      env: {},
      variables: ['PMS_ORIGIN', 'PMS_PUBLIC_SERVICE_KEY', 'CANONICAL_ORIGIN', 'ALLOWED_HOSTS'],
    },
  ]

function definedOnly(env: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  )
}

test.describe('khởi động với cấu hình sai (tiến trình thật)', () => {
  test.beforeAll(async () => {
    // `import()` động: Playwright biên dịch spec sang CommonJS, không nạp tĩnh được module dùng `import.meta`.
    const { createRuntimeProject } = await import('./support/temp-project.mjs')
    runtimeDir = createRuntimeProject()
  })
  test.afterAll(() => {
    if (runtimeDir) rmSync(runtimeDir, { recursive: true, force: true })
  })

  cases.forEach(({ name, env, variables }, index) => {
    test(`${name}: tiến trình thoát mã ≠ 0, nêu tên biến, không lộ giá trị`, async () => {
      const outcome = await startWith(definedOnly(env), 3300 + index, 30_000)
      expect(outcome.timedOut, `tiến trình không thoát.\n${outcome.output}`).toBe(false)
      expect(outcome.exitCode).not.toBe(0)
      for (const variable of variables) expect(outcome.output).toContain(variable)
      expect(outcome.output).not.toContain(SENTINEL)
      expect(outcome.output).not.toContain(VALID_CONFIG_ENV.PMS_PUBLIC_SERVICE_KEY)
    })
  })

  test('đối chứng dương: cấu hình hợp lệ thì server khởi động và phục vụ', async () => {
    const port = 3399
    const child = spawn(process.execPath, [nextBin, 'start', '--port', String(port)], {
      cwd: runtimeDir,
      env: {
        PATH: process.env.PATH ?? '',
        HOME: process.env.HOME ?? '',
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        ...VALID_CONFIG_ENV,
        // FE-09 M2: `Host` phải nằm trong `ALLOWED_HOSTS` (khớp cả cổng), và danh sách phải chứa host của
        // `CANONICAL_ORIGIN`. Server chạy ở cổng riêng của ca này, nên cả hai nêu đúng cổng đó; giữ cổng của server
        // E2E chung thì request của ca này bị 400.
        CANONICAL_ORIGIN: `http://localhost:${port}`,
        ALLOWED_HOSTS: `localhost:${port}`,
      },
    })
    try {
      await expect
        .poll(
          async () => (await fetch(`http://localhost:${port}/`).catch(() => undefined))?.status,
          { timeout: 30_000 },
        )
        .toBe(200)
    } finally {
      child.kill('SIGKILL')
    }
  })
})
