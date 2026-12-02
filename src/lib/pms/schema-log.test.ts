// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture } from '../../../e2e/support/pms-contract'
import {
  captureLogs,
  startMockWebsiteTarget,
  pointWebsiteAt,
  TEST_SERVICE_KEY,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import type { MockPms, MockScenario } from '../../../e2e/support/mock-pms/server.mjs'
import { createQuote, getRoomType, getSiteConfig, getWebsiteContent, listRoomTypes } from './index'
import { logPmsCall } from './transport/log'
import { disableContentCacheForTests } from './etag-store'

// FE-04 CL-1: log của lời gọi bị từ chối vì sai schema nêu JSON path của trường vi phạm, KHÔNG nêu giá trị,
// thân phản hồi hay khóa dịch vụ; kết quả trả cho người gọi và phán quyết của validator không đổi.

const SECRET = 'SENTINEL-FIELD-VALUE'

let mock: MockPms
let logs: CapturedLog[]

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})
beforeEach(() => {
  vi.restoreAllMocks()
  mock.reset()
  pointWebsiteAt(mock.origin)
  // Mỗi lần đọc phải tới PMS: bộ nhớ nội dung được kiểm ở `content-cache.test.ts`.
  disableContentCacheForTests()
  logs = captureLogs()
})
afterAll(async () => {
  await mock.close()
})

const body = (value: unknown, status = 200): MockScenario => ({
  kind: 'raw',
  status,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(value),
})

function onlyRecord(): Record<string, unknown> {
  expect(logs).toHaveLength(1)
  const text = logs[0]?.text ?? ''
  expect(text).not.toContain(SECRET)
  expect(text).not.toContain(TEST_SERVICE_KEY)
  return JSON.parse(text)
}

describe('log lỗi schema', () => {
  it('bản công bố có heroTitle null: ghi đúng /content/heroTitle, không giá trị nào', async () => {
    const published = fixture('website-content.localized-vi')
    published.content = { ...published.content, heroTitle: null, aboutText: SECRET }
    mock.enqueue('getWebsiteContent', body(published))
    const result = await getWebsiteContent('vi')
    // Kết quả cho người gọi giữ nguyên: không thêm trường nào.
    expect(result).toEqual({
      ok: false,
      failure: {
        kind: 'invalid-response',
        reason: 'schema',
        status: 200,
        requestId: expect.any(String),
      },
    })
    expect(onlyRecord()).toMatchObject({
      event: 'pms_call',
      operation: 'getWebsiteContent',
      outcome: 'invalid-response:schema',
      status: 200,
      invalidPaths: ['/content/heroTitle'],
    })
    expect(logs[0]?.level).toBe('error')
  })

  it('giá trị sai kiểu: chỉ đường dẫn, không giá trị', async () => {
    const site = fixture('site-config.localized-vi')
    mock.enqueue('getSiteConfig', body({ ...site, bookingEnabled: SECRET }))
    await getSiteConfig('vi')
    expect(onlyRecord().invalidPaths).toEqual(['/bookingEnabled'])
  })

  it('thiếu trường bắt buộc trong mảng: đường dẫn gồm chỉ số và tên trường', async () => {
    const list = fixture('room-types.localized-vi')
    delete list.roomTypes[1].name
    list.roomTypes[0].name = SECRET
    mock.enqueue('listRoomTypes', body(list))
    await listRoomTypes('vi')
    expect(onlyRecord().invalidPaths).toEqual(['/roomTypes/1/name'])
  })

  it('thuộc tính lạ: ghi đường dẫn đối tượng cha, không ghi tên hay giá trị lạ', async () => {
    const detail = fixture('room-type-detail.localized-vi')
    detail.roomType[SECRET] = SECRET
    mock.enqueue('getRoomType', body(detail))
    await getRoomType('deluxe-double', 'vi')
    expect(onlyRecord().invalidPaths).toEqual(['/roomType'])
  })

  it('phong bì lỗi sai schema cũng nêu đường dẫn', async () => {
    mock.enqueue('getSiteConfig', body({ requestId: SECRET }, 500))
    await getSiteConfig('vi')
    const record = onlyRecord()
    expect(record.outcome).toBe('invalid-response:schema')
    expect(record.invalidPaths).toEqual([expect.stringMatching(/^\/[A-Za-z]+$/)])
  })

  it('tham số sai (không phải body) không đưa tên tham số vào log', async () => {
    await getRoomType(SECRET, 'vi')
    expect(onlyRecord()).not.toHaveProperty('invalidPaths')
    expect(mock.requests).toHaveLength(0)
  })

  it('đầu vào sai schema không rời website: nêu đường dẫn, không giá trị', async () => {
    const request = fixture('quote.request')
    request.adults = SECRET
    await createQuote(request)
    const record = onlyRecord()
    expect(record.outcome).toBe('invalid-request')
    expect(record.invalidPaths).toEqual(['/adults'])
    expect(mock.requests).toHaveLength(0)
  })

  it('thành công và lỗi không liên quan schema không có invalidPaths', async () => {
    await getSiteConfig('vi')
    mock.enqueue('getSiteConfig', { kind: 'fixture', fixture: 'error.internal-error' })
    await getSiteConfig('vi')
    expect(logs).toHaveLength(2)
    for (const log of logs) expect(JSON.parse(log.text)).not.toHaveProperty('invalidPaths')
  })

  it('lớp chặn của log: đoạn đường dẫn lạ bị che, số lượng bị giới hạn', () => {
    logPmsCall('error', {
      operation: 'getSiteConfig',
      requestId: 'id',
      outcome: 'invalid-response:schema',
      durationMs: 1,
      invalidPaths: [`/content/${SECRET} x@y.z`, ...Array.from({ length: 40 }, () => '/a')],
    })
    expect(onlyRecord().invalidPaths).toEqual([
      '/content/?',
      ...Array.from({ length: 19 }, () => '/a'),
    ])
  })
})
