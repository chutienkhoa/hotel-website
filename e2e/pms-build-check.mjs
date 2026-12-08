// Chạy adapter bên trong BẢN BUILD PRODUCTION của Next.js, nối với mock PMS (FE-02, TP-F2-82, 87).
// Những điều chỉ build thật chứng minh được: `fetch` đã được Next.js bọc vẫn từ chối redirect và giữ phân
// loại lỗi; `cache()` của React khử trùng trong một lần render; khóa dịch vụ, schema và mock không lọt vào
// tài nguyên trình duyệt; log của server không chứa bí mật hay PII.
//
// Làm trên bản sao tạm (route thử không bao giờ nằm trong cây làm việc). Dùng giá trị tổng hợp.
// Chỉ dừng đúng tiến trình `next start` do script này tạo.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:net'
import { join, sep } from 'node:path'
import { MOCK_PREVIEW_TOKEN, startMockPms } from './support/mock-pms/server.mjs'
import {
  build,
  createTempProject,
  gitStatus,
  nextBin,
  root,
  writeProjectFile,
} from './support/temp-project.mjs'

const SERVICE_KEY = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-BLD'
const SECRETS = {
  serviceKey: SERVICE_KEY,
  idempotencyKey: 'PROBE-SECRET-IDEMPOTENCY-0001',
  session: 'PROBE-SECRET-SESSION-00000001',
  linkToken: 'PROBE-SECRET-LINK-TOKEN-0001',
  previewToken: MOCK_PREVIEW_TOKEN,
  email: 'probe.secret@pii.invalid',
  fullName: 'PROBE-SECRET Guest',
}
const fixtures = join(root, 'docs/development/contracts/public-api-v1/fixtures')
const fixture = (name) => JSON.parse(readFileSync(join(fixtures, `${name}.json`), 'utf8'))

const booking = fixture('booking-submit.request')
booking.guest = { ...booking.guest, email: SECRETS.email, fullName: SECRETS.fullName }

/** Nhúng dữ liệu vào route thử dưới dạng `JSON.parse(…)` để không bị suy kiểu chuỗi rộng. */
const inline = (value) => `JSON.parse(${JSON.stringify(JSON.stringify(value))})`

// Route thử: chạy từng operation và chỉ trả tên kết quả, không trả dữ liệu nhạy cảm.
const ROUTE = [
  'import {',
  '  cancelManageBooking, createQuote, exchangeManageToken, getManageBooking, getRoomType,',
  '  getRoomTypeImage, getSiteConfig, getWebsiteContent, getWebsiteContentPreview, listRoomTypes,',
  '  newIdempotencyKey, reconcileBooking, requestManageLink, searchAvailability, submitBooking,',
  "} from '@/lib/pms'",
  "import type { PmsResult } from '@/lib/pms'",
  '',
  'const describe = (r: PmsResult<unknown>) =>',
  '  r.ok',
  '    ? `ok:${r.meta.status}`',
  "    : r.failure.kind === 'transport'",
  '      ? `transport:${r.failure.reason}:${r.failure.sent}`',
  "      : r.failure.kind === 'invalid-response'",
  '        ? `invalid-response:${r.failure.reason}`',
  '        : r.failure.kind',
  '',
  'export async function GET(request: Request) {',
  "  const mode = new URL(request.url).searchParams.get('mode')",
  "  if (mode === 'single') {",
  "    return Response.json({ result: describe(await getSiteConfig('vi', { clientIp: '203.0.113.9' })) })",
  '  }',
  `  const booking = ${inline(booking)}`,
  `  const key = '${SECRETS.idempotencyKey}'`,
  `  const session = '${SECRETS.session}'`,
  '  const image = await getRoomTypeImage({',
  "    slug: 'deluxe-room', imageId: '6b1f0f8e-3c1a-4b57-9d2a-1f6a0c2b9e11', variant: 'card',",
  '  })',
  '  const imageBytes =',
  '    image.ok && image.data.status === 200',
  '      ? (await new Response(image.data.body).arrayBuffer()).byteLength',
  '      : 0',
  '  return Response.json({',
  "    getSiteConfig: describe(await getSiteConfig('vi')),",
  "    getSiteConfigAgain: describe(await getSiteConfig('vi', { signal: request.signal })),",
  "    getWebsiteContent: describe(await getWebsiteContent('en')),",
  `    getWebsiteContentPreview: describe(await getWebsiteContentPreview('${MOCK_PREVIEW_TOKEN}', 'en')),`,
  "    listRoomTypes: describe(await listRoomTypes('vi')),",
  "    getRoomType: describe(await getRoomType('deluxe-room', 'vi')),",
  '    getRoomTypeImage: `${describe(image)}:${imageBytes}`,',
  `    searchAvailability: describe(await searchAvailability(${inline(fixture('availability-search.request'))})),`,
  `    createQuote: describe(await createQuote(${inline(fixture('quote.request'))})),`,
  '    submitBooking: (await submitBooking(booking, key)).outcome,',
  '    submitReplay: await submitBooking(booking, key).then((r) =>',
  "      r.outcome === 'confirmed' ? `${r.outcome}:${r.replayed}` : r.outcome),",
  '    reconcileBooking: (await reconcileBooking(key)).outcome,',
  '    freshKeyLength: newIdempotencyKey().length,',
  `    requestManageLink: describe(await requestManageLink({ reference: '7K3M9Q2XDA', email: '${SECRETS.email}' })),`,
  `    exchangeManageToken: describe(await exchangeManageToken('${SECRETS.linkToken}')),`,
  '    getManageBooking: describe(await getManageBooking(session)),',
  '    cancelManageBooking: (await cancelManageBooking(session, key)).outcome,',
  '  })',
  '}',
]

// Trang thử khử trùng: hai component cùng đọc, chỉ được một request mỗi loại cho mỗi lần render.
const PAGE = [
  "import { getRoomType, getSiteConfig } from '@/lib/pms'",
  '',
  "export const dynamic = 'force-dynamic'",
  '',
  'async function HotelName() {',
  "  const [site] = await Promise.all([getSiteConfig('vi'), getRoomType('deluxe-room', 'vi')])",
  '  return <p data-testid="probe-name">{site.ok ? site.data.hotelName : \'unavailable\'}</p>',
  '}',
  '',
  'export default async function Probe() {',
  "  await Promise.all([getSiteConfig('vi'), getRoomType('deluxe-room', 'vi')])",
  '  return (',
  '    <main>',
  '      <HotelName />',
  '      <HotelName />',
  '    </main>',
  '  )',
  '}',
]

const EXPECTED = {
  getSiteConfig: 'ok:200',
  getSiteConfigAgain: 'ok:304',
  getWebsiteContent: 'ok:200',
  getWebsiteContentPreview: 'ok:200',
  listRoomTypes: 'ok:200',
  getRoomType: 'ok:200',
  getRoomTypeImage: 'ok:200:25',
  searchAvailability: 'ok:200',
  createQuote: 'ok:201',
  submitBooking: 'confirmed',
  submitReplay: 'confirmed:true',
  reconcileBooking: 'confirmed',
  freshKeyLength: 43,
  requestManageLink: 'ok:202',
  exchangeManageToken: 'ok:200',
  getManageBooking: 'ok:200',
  cancelManageBooking: 'cancelled',
}

let failed = false
function check(condition, message) {
  if (condition) console.log(`  đạt: ${message}`)
  else {
    console.error(`FAIL: ${message}`)
    failed = true
  }
}

function walk(directory, skip = () => false) {
  return readdirSync(directory).flatMap((name) => {
    const full = join(directory, name)
    if (skip(full)) return []
    return statSync(full).isDirectory() ? walk(full, skip) : [full]
  })
}

const containing = (files, needle) => files.filter((file) => readFileSync(file).includes(needle))

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

const statusBefore = gitStatus()
const workdir = createTempProject()
let mock
let attacker
let server
let serverOutput = ''

try {
  writeProjectFile(workdir, 'src/app/api/pms-probe/route.ts', ROUTE)
  writeProjectFile(workdir, 'src/app/[locale]/pms-probe/page.tsx', PAGE)
  mock = await startMockPms({ serviceKey: SERVICE_KEY })
  attacker = await startMockPms({ serviceKey: SERVICE_KEY })
  const port = await freePort()
  const env = {
    PMS_ORIGIN: mock.origin,
    PMS_PUBLIC_SERVICE_KEY: SERVICE_KEY,
    CANONICAL_ORIGIN: `http://localhost:${port}`,
    ALLOWED_HOSTS: `localhost:${port}`,
    // Kiểm tra này đo từng request tới PMS (khử trùng trong một lần render, `If-None-Match`, chuyển `X-Forwarded-For`,
    // từ chối redirect, phân loại lỗi truyền tải). Bộ nhớ nội dung dùng chung (`etag-store.ts`, mặc định 60 giây) trả
    // bản lưu mà không gọi PMS nên che hết các phép đo đó; tắt nó thì mỗi lần đọc hỏi PMS như lúc viết kiểm tra này.
    // Hành vi của bộ nhớ nội dung có test riêng (`etag-store.test.ts`).
    PMS_CONTENT_CACHE_TTL_SECONDS: '0',
  }
  const built = build(workdir, env)
  check(built.status === 0, `build production có route dùng adapter (exit=${built.status})`)
  if (built.status !== 0) throw new Error(built.output)
  check(mock.requests.length === 0, 'build không gọi PMS')

  server = spawn(process.execPath, [nextBin, 'start', '--port', String(port)], {
    cwd: workdir,
    env: {
      PATH: process.env.PATH ?? '',
      HOME: process.env.HOME ?? '',
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      ...env,
    },
  })
  server.stdout.on('data', (chunk) => (serverOutput += String(chunk)))
  server.stderr.on('data', (chunk) => (serverOutput += String(chunk)))
  const base = `http://localhost:${port}`
  // Chờ server bằng một tệp tĩnh. Từ FE-03 mọi trang (kể cả `/`) đọc `site-config` qua layout, nên chờ bằng
  // một trang sẽ trộn request của vòng chờ vào số request được đo bên dưới.
  for (let attempt = 0; ; attempt += 1) {
    if (
      await fetch(`${base}/icon.svg`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break
    if (attempt > 150) throw new Error(`next start không sẵn sàng.\n${serverOutput}`)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  check(mock.requests.length === 0, 'chờ server sẵn sàng không gọi PMS')

  console.log('14 operation trong runtime Next.js')
  const all = await fetch(`${base}/api/pms-probe`)
  const text = await all.text()
  const outcome = all.ok ? JSON.parse(text) : {}
  for (const [name, expected] of Object.entries(EXPECTED)) {
    check(outcome[name] === expected, `${name} = ${expected} (nhận ${outcome[name]})`)
  }
  const conditional = mock.requests.filter((r) => r.operation === 'getSiteConfig')
  check(
    conditional.length === 2 &&
      !conditional[0].headers['if-none-match'] &&
      Boolean(conditional[1].headers['if-none-match']),
    'hỏi lại có điều kiện bằng If-None-Match qua fetch của Next.js',
  )

  console.log('khử trùng trong một lần render')
  const htmlBodies = []
  for (let render = 1; render <= 2; render += 1) {
    mock.reset()
    const page = await fetch(`${base}/pms-probe`)
    const html = await page.text()
    htmlBodies.push(html)
    check(page.ok && html.includes(fixture('site-config.ok').hotelName), `trang ${render} render`)
    const count = (operation) => mock.requests.filter((r) => r.operation === operation).length
    check(
      count('getSiteConfig') === 1 && count('getRoomType') === 1,
      `3 lời gọi mỗi loại ⇒ 1 request (site-config ${count('getSiteConfig')}, room-type ${count('getRoomType')})`,
    )
  }
  const rsc = await fetch(`${base}/pms-probe`, { headers: { RSC: '1' } }).then((r) => r.text())

  console.log('biên truyền tải trong runtime Next.js')
  const single = async () => {
    const response = await fetch(`${base}/api/pms-probe?mode=single`)
    return (await response.json()).result
  }
  mock.reset()
  check((await single()).startsWith('ok:'), 'lời gọi đơn thành công')
  check(
    mock.requests[0]?.headers['x-forwarded-for'] === '203.0.113.9',
    'clientIp được chuyển tiếp đúng',
  )
  for (const status of [302, 307]) {
    mock.enqueue('getSiteConfig', {
      kind: 'redirect',
      status,
      location: `${attacker.origin}/api/public/v1/site-config`,
    })
    check(
      (await single()) === 'invalid-response:redirect',
      `redirect ${status} sang origin khác bị từ chối`,
    )
  }
  check(attacker.requests.length === 0, 'origin khác không nhận request nào (không lộ khóa)')
  mock.enqueue('getSiteConfig', { kind: 'disconnect' })
  check((await single()) === 'transport:connection:unknown', 'đứt kết nối ⇒ sent unknown')
  await mock.close()
  mock = undefined
  check((await single()) === 'transport:connection:no', 'PMS tắt ⇒ sent no')

  console.log('bí mật, schema và mock trong bản build, phản hồi và log')
  const nextDirectory = join(workdir, '.next')
  const browser = walk(join(nextDirectory, 'static'))
  const everything = walk(nextDirectory, (path) => path.startsWith(join(nextDirectory, 'cache')))
  check(browser.length > 0, `quét ${browser.length} tệp .next/static`)
  check(
    containing(everything, 'schemas.hotel.invalid').length > 0,
    'đối chứng dương: schema canonical có trong bundle server',
  )
  for (const needle of [
    SERVICE_KEY,
    'schemas.hotel.invalid',
    'X-PMS-Service-Key',
    'PMS_PUBLIC_SERVICE_KEY',
  ]) {
    check(containing(browser, needle).length === 0, `tài nguyên trình duyệt không chứa ${needle}`)
  }
  check(containing(everything, SERVICE_KEY).length === 0, 'khóa dịch vụ không bị nhúng vào build')
  for (const needle of ['__mock', 'startMockPms', 'mock-pms']) {
    // `.next/standalone` chép `package.json` của dự án; script `mock:pms` ở đó chỉ là tên lệnh, không phải mã mock.
    const found = containing(
      everything.filter((file) => !file.endsWith(`${sep}package.json`)),
      needle,
    )
    check(
      found.length === 0,
      `bản build không chứa mã mock (${needle})${
        found.length
          ? `: ${found
              .slice(0, 5)
              .map((file) => file.replace(workdir, ''))
              .join(', ')}`
          : ''
      }`,
    )
  }
  for (const body of [text, rsc, ...htmlBodies]) {
    for (const [name, value] of Object.entries(SECRETS)) {
      if (body.includes(value)) check(false, `phản hồi HTTP chứa ${name}`)
    }
  }
  check(true, 'đã quét phản hồi route, HTML và RSC')
  check(
    serverOutput.includes('"event":"pms_call"'),
    'đối chứng dương: log server có bản ghi adapter',
  )
  for (const [name, value] of Object.entries(SECRETS)) {
    check(!serverOutput.includes(value), `log server không chứa ${name}`)
  }
  check(
    !/idempotencyKey=|\/api\/public\/v1/.test(serverOutput),
    'log server không chứa URL gọi PMS',
  )
} catch (error) {
  console.error(error)
  failed = true
} finally {
  server?.kill('SIGKILL')
  await mock?.close()
  await attacker?.close()
  rmSync(workdir, { recursive: true, force: true })
}

const statusAfter = gitStatus()
check(statusBefore === statusAfter, 'cây làm việc không đổi')
check(!existsSync(workdir), 'bản sao tạm đã xóa')
process.exit(failed ? 1 : 0)
