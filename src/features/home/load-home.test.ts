// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomTypeDetail, RoomTypeList } from '@/lib/pms'
import type { SiteView } from '@/features/website-config/view-model'
import { loadHome, loadRoomHighlights } from './load-home'

const pms = vi.hoisted(() => ({
  getWebsiteContent: vi.fn(),
  listRoomTypes: vi.fn(),
  getRoomType: vi.fn(),
}))
vi.mock('@/lib/pms', () => pms)
const images = vi.hoisted(() => ({ heroImage: vi.fn(), galleryImages: vi.fn() }))
vi.mock('@/features/website-config/hero-images', () => ({ heroImage: images.heroImage }))
vi.mock('@/features/website-config/gallery-images', () => ({
  galleryImages: images.galleryImages,
}))

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const list: RoomTypeList = fixture('room-types.ok')
const detail: RoomTypeDetail = fixture('room-type-detail.ok')
const ok = <T>(data: T) => ({ ok: true, data })
const failed = (failure: object) => ({ ok: false, failure })

const room = (n: number): RoomTypeList['roomTypes'][number] => ({
  roomTypeCode: `R${n}`,
  slug: `phong-${n}`,
  name: `Phòng ${n}`,
  capacity: n,
  coverImage: null,
})

const site: SiteView = {
  hotelName: 'Khách sạn A',
  tagline: 'Khẩu hiệu',
  templateCode: 'modern-tropical',
  bookingEnabled: false,
  contact: { address: 'Địa chỉ A' },
}

beforeEach(() => {
  vi.resetAllMocks()
  images.galleryImages.mockReturnValue([])
})

describe('loadHome', () => {
  it('ghép nội dung công bố với ảnh của instance theo locale', async () => {
    pms.getWebsiteContent.mockResolvedValue(ok(fixture('website-content.ok')))
    images.heroImage.mockImplementation((slot: string) =>
      slot === 'home' ? { src: '/instance/hero/home.webp' } : { src: '/instance/hero/coast.webp' },
    )
    const state = await loadHome(site, 'en')
    expect(images.galleryImages).toHaveBeenCalledWith('en')
    expect(images.heroImage.mock.calls.map(([slot]) => slot).sort()).toEqual([
      'home',
      'home-location',
    ])
    expect(state).toMatchObject({
      kind: 'ready',
      content: {
        hero: { image: { src: '/instance/hero/home.webp' } },
        location: { address: 'Địa chỉ A', imageSrc: '/instance/hero/coast.webp' },
      },
    })
  })

  it.each([
    { kind: 'pms-error', code: 'NOT_FOUND' },
    { kind: 'pms-error', code: 'RATE_LIMITED' },
    { kind: 'transport', reason: 'timeout' },
    { kind: 'invalid-response', reason: 'schema' },
  ])('lỗi %o ⇒ tạm gián đoạn, không mang chi tiết ra ngoài', async (failure) => {
    pms.getWebsiteContent.mockResolvedValue(failed(failure))
    await expect(loadHome(site, 'vi')).resolves.toEqual({ kind: 'unavailable' })
  })
})

describe('loadRoomHighlights', () => {
  it('ảnh qua route cùng origin kèm contentVersion; mô tả từ chi tiết', async () => {
    pms.listRoomTypes.mockResolvedValue(ok(list))
    pms.getRoomType.mockResolvedValue(ok(detail))
    const state = await loadRoomHighlights()
    expect(state).toEqual({
      kind: 'ready',
      rooms: [
        {
          slug: 'deluxe-double',
          name: 'Deluxe Double',
          capacity: 2,
          description: 'Phòng 32 m², ban công.',
          image: {
            src: '/media/room-types/deluxe-double/a1b2c3d4-0000-4000-8000-000000000001?v=2',
            alt: 'Phòng Deluxe hướng biển',
          },
        },
        {
          slug: 'family-suite',
          name: 'Family Suite',
          capacity: 4,
          description: 'Phòng 32 m², ban công.',
          image: undefined,
        },
      ],
    })
  })

  it('chỉ ba phòng đầu theo thứ tự PMS, chỉ gọi chi tiết cho ba phòng đó', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [5, 3, 1, 2, 4].map(room) }))
    pms.getRoomType.mockResolvedValue(ok({ roomType: { ...detail.roomType, description: '  ' } }))
    const state = await loadRoomHighlights()
    expect(pms.getRoomType.mock.calls.map(([slug]) => slug)).toEqual([
      'phong-5',
      'phong-3',
      'phong-1',
    ])
    expect(state.kind === 'ready' && state.rooms.map((item) => item.description)).toEqual([
      undefined,
      undefined,
      undefined,
    ])
  })

  it('phòng vừa ngừng công bố bị bỏ; lỗi chi tiết khác chỉ mất mô tả', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [1, 2, 3, 4].map(room) }))
    pms.getRoomType.mockImplementation(async (slug: string) => {
      if (slug === 'phong-1') return failed({ kind: 'pms-error', code: 'NOT_FOUND' })
      if (slug === 'phong-2') return failed({ kind: 'transport', reason: 'timeout' })
      return ok(detail)
    })
    const state = await loadRoomHighlights()
    expect(state).toMatchObject({
      kind: 'ready',
      rooms: [{ slug: 'phong-2', description: undefined }, { slug: 'phong-3' }],
    })
    expect(state.kind === 'ready' && state.rooms).toHaveLength(2)
  })

  it('không phòng công bố ⇒ danh sách rỗng; lỗi danh sách ⇒ error', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [] }))
    await expect(loadRoomHighlights()).resolves.toEqual({ kind: 'ready', rooms: [] })
    pms.listRoomTypes.mockResolvedValue(failed({ kind: 'pms-error', code: 'RATE_LIMITED' }))
    await expect(loadRoomHighlights()).resolves.toEqual({ kind: 'error' })
    expect(pms.getRoomType).not.toHaveBeenCalled()
  })
})
