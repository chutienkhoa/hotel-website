// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomTypeDetailLocalized, RoomTypeListLocalized } from '@/lib/pms'
import { loadCatalog, loadMoreRooms, loadRoom } from './load-rooms'
import { mainFeatures, toAmenities, widePhoto, type RoomDetail } from './view-model'

const pms = vi.hoisted(() => ({ listRoomTypes: vi.fn(), getRoomType: vi.fn() }))
vi.mock('@/lib/pms', () => pms)
// Địa chỉ khách của request đang dựng trang: loader phải đưa nó vào mọi lời gọi PMS (AC-F6-21).
const CONTEXT = vi.hoisted(() => ({ clientIp: '203.0.113.7' }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => CONTEXT }))

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const detail: RoomTypeDetailLocalized = fixture('room-type-detail.localized-vi')
const ok = <T>(data: T) => ({ ok: true, data })
const failed = (failure: object) => ({ ok: false, failure })

const listed = (n: number): RoomTypeListLocalized['roomTypes'][number] => ({
  roomTypeCode: `R${n}`,
  slug: `phong-${n}`,
  name: `Phòng ${n}`,
  capacity: n,
  coverImage: null,
})
const image = (n: number, isCover = false) => ({
  imageId: `anh-${n}`,
  altText: `Ảnh ${n}`,
  isCover,
  displayOrder: n,
  contentVersion: n,
  width: 1600,
  height: 900,
})
const withGallery = (gallery: ReturnType<typeof image>[]): RoomTypeDetailLocalized => ({
  ...detail,
  roomType: { ...detail.roomType, gallery },
})

beforeEach(() => {
  vi.resetAllMocks()
})

describe('toAmenities', () => {
  it('chỉ mã của hợp đồng, không lặp; mã lạ bị bỏ', () => {
    expect(
      toAmenities(['AIR_CONDITIONING', 'BALCONY', 'WIFI', 'WIFI', 'JACUZZI', '__proto__']),
    ).toEqual(['airConditioning', 'balcony', 'wifi'])
  })
})

describe('mainFeatures', () => {
  const room = (amenities: string[], view?: string) =>
    ({ amenities: toAmenities(amenities), view }) as RoomDetail

  it('tối đa sáu ô; hướng nhìn chỉ vào khi còn chỗ', () => {
    expect(mainFeatures(room(['WIFI'], 'Hướng vườn'))).toEqual([
      { kind: 'amenity', key: 'wifi' },
      { kind: 'view', text: 'Hướng vườn', lang: undefined },
    ])
    const many = ['WIFI', 'AIR_CONDITIONING', 'BALCONY', 'BREAKFAST', 'TV', 'SAFE', 'MINIBAR']
    expect(mainFeatures(room(many, 'Hướng vườn')).map((item) => item.kind)).toEqual(
      Array(6).fill('amenity'),
    )
  })
})

describe('loadCatalog', () => {
  it('mọi loại phòng theo thứ tự PMS, mô tả và tiện nghi từ chi tiết, không mang mã loại phòng', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [5, 3, 1, 2, 4].map(listed) }))
    pms.getRoomType.mockResolvedValue(ok(detail))
    const state = await loadCatalog('en')
    expect(pms.listRoomTypes).toHaveBeenCalledWith('en', CONTEXT)
    expect(pms.getRoomType).toHaveBeenCalledTimes(5)
    expect(state.kind === 'ready' && state.rooms.map((room) => room.slug)).toEqual(
      [5, 3, 1, 2, 4].map((n) => `phong-${n}`),
    )
    expect(state.kind === 'ready' && state.rooms[0]?.amenities).toEqual(
      toAmenities(detail.roomType.amenities),
    )
    expect(JSON.stringify(state)).not.toMatch(/roomTypeCode|"R5"/)
  })

  it('phòng vừa ngừng công bố bị bỏ; lỗi chi tiết khác chỉ mất mô tả và tiện nghi', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [1, 2].map(listed) }))
    pms.getRoomType.mockImplementation(async (slug: string) =>
      slug === 'phong-1'
        ? failed({ kind: 'pms-error', code: 'NOT_FOUND' })
        : failed({ kind: 'pms-error', code: 'RATE_LIMITED' }),
    )
    const state = await loadCatalog('vi')
    expect(state).toMatchObject({
      kind: 'ready',
      rooms: [{ slug: 'phong-2', description: undefined, amenities: [] }],
    })
    expect(state.kind === 'ready' && state.rooms).toHaveLength(1)
  })

  it('không phòng nào ⇒ rỗng; danh sách lỗi ⇒ lỗi, không mang chi tiết', async () => {
    pms.listRoomTypes.mockResolvedValueOnce(ok({ roomTypes: [] }))
    await expect(loadCatalog('vi')).resolves.toEqual({ kind: 'ready', rooms: [] })
    pms.listRoomTypes.mockResolvedValueOnce(failed({ kind: 'transport', reason: 'timeout' }))
    await expect(loadCatalog('vi')).resolves.toEqual({ kind: 'error' })
  })
})

describe('loadRoom', () => {
  it('ảnh theo displayOrder, mở ở ảnh bìa; ba biến thể qua route cùng origin', async () => {
    pms.getRoomType.mockResolvedValue(ok(withGallery([image(3), image(2, true), image(1)])))
    const state = await loadRoom('deluxe-double', 'vi')
    if (state.kind !== 'ready') throw new Error(state.kind)
    const path = '/media/room-types/deluxe-double'
    expect(state.room.photos.map((photo) => photo.id)).toEqual(['anh-1', 'anh-2', 'anh-3'])
    expect(state.room.coverIndex).toBe(1)
    expect(state.room.photos[1]).toEqual({
      id: 'anh-2',
      src: `${path}/anh-2?v=2&variant=detail`,
      thumb: `${path}/anh-2?v=2`,
      alt: 'Ảnh 2',
    })
    expect(state.room.shareImage).toBe(`${path}/anh-2?v=2&variant=hero`)
    expect(widePhoto(state.room)?.id).toBe('anh-1')
    expect(JSON.stringify(state)).not.toContain('roomTypeCode')
  })

  it('diện tích, giường, hướng nhìn, mô tả chi tiết; bản gốc mang lang="vi"; chưa cấu hình thì vắng', async () => {
    const english: RoomTypeDetailLocalized = fixture('room-type-detail.localized-en')
    pms.getRoomType.mockResolvedValue(ok(english))
    const state = await loadRoom('deluxe-double', 'en')
    if (state.kind !== 'ready') throw new Error(state.kind)
    expect(state.room).toMatchObject({
      area: 32,
      bedType: '1 King bed',
      bedTypeLang: undefined,
      view: 'Sea view',
      detailDescription: english.roomType.detailDescription,
      detailDescriptionLang: 'vi',
    })

    // PMS chưa cấu hình (chuỗi rỗng, null) hoặc bản PMS cũ (không có trường).
    const empty = {
      ...detail.roomType,
      detailDescription: ' ',
      areaSqm: null,
      bedType: '',
      view: '',
    }
    const old = { ...detail.roomType }
    delete old.detailDescription
    delete old.areaSqm
    delete old.bedType
    delete old.view
    for (const roomType of [empty, old]) {
      pms.getRoomType.mockResolvedValue(ok({ ...detail, roomType }))
      const result = await loadRoom('deluxe-double', 'vi')
      if (result.kind !== 'ready') throw new Error(result.kind)
      for (const key of ['detailDescription', 'area', 'bedType', 'view'] as const) {
        expect(result.room[key], key).toBeUndefined()
      }
    }
  })

  it.each([
    { gallery: [], wide: undefined },
    { gallery: [image(1)], wide: undefined },
    { gallery: [image(1), image(2)], wide: 'anh-2' },
  ])('$gallery.length ảnh, không đánh dấu bìa ⇒ mở ở ảnh đầu', async ({ gallery, wide }) => {
    pms.getRoomType.mockResolvedValue(ok(withGallery(gallery)))
    const state = await loadRoom('deluxe-double', 'vi')
    if (state.kind !== 'ready') throw new Error(state.kind)
    expect(state.room.coverIndex).toBe(0)
    expect(widePhoto(state.room)?.id).toBe(wide)
  })

  it.each([
    [{ kind: 'pms-error', code: 'NOT_FOUND' }, 'not-found'],
    [{ kind: 'invalid-request', fields: ['slug'] }, 'not-found'],
    [{ kind: 'pms-error', code: 'RATE_LIMITED' }, 'unavailable'],
    [{ kind: 'transport', reason: 'timeout' }, 'unavailable'],
    [{ kind: 'invalid-response', reason: 'schema' }, 'unavailable'],
  ])('lỗi %o ⇒ %s', async (failure, kind) => {
    pms.getRoomType.mockResolvedValue(failed(failure))
    await expect(loadRoom('x', 'vi')).resolves.toEqual({ kind })
  })
})

describe('loadMoreRooms', () => {
  it('tối đa ba phòng khác theo thứ tự PMS, không gọi chi tiết', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [1, 2, 3, 4, 5].map(listed) }))
    const rooms = await loadMoreRooms('phong-2', 'vi')
    expect(rooms.map((room) => room.slug)).toEqual(['phong-1', 'phong-3', 'phong-4'])
    expect(pms.getRoomType).not.toHaveBeenCalled()
  })

  it('danh sách lỗi ⇒ rỗng', async () => {
    pms.listRoomTypes.mockResolvedValue(failed({ kind: 'transport', reason: 'connection' }))
    await expect(loadMoreRooms('phong-1', 'vi')).resolves.toEqual([])
  })
})
