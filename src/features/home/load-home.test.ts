// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomTypeDetailLocalized, RoomTypeListLocalized } from '@/lib/pms'
import type { SiteView } from '@/features/website-config/view-model'
import { loadHome, loadRoomHighlights } from './load-home'

const pms = vi.hoisted(() => ({
  getWebsiteContent: vi.fn(),
  listRoomTypes: vi.fn(),
  getRoomType: vi.fn(),
}))
vi.mock('@/lib/pms', () => pms)
// Địa chỉ khách của request đang dựng trang: loader phải đưa nó vào mọi lời gọi PMS (AC-F6-21).
const CONTEXT = vi.hoisted(() => ({ clientIp: '203.0.113.7' }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => CONTEXT }))
const images = vi.hoisted(() => ({ heroImage: vi.fn() }))
vi.mock('@/features/website-config/hero-images', () => ({ heroImage: images.heroImage }))

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(process.cwd(), `docs/development/contracts/public-api-v1/fixtures/${name}.json`),
      'utf8',
    ),
  )
const list: RoomTypeListLocalized = fixture('room-types.localized-vi')
const detail: RoomTypeDetailLocalized = fixture('room-type-detail.localized-vi')
const ok = <T>(data: T) => ({ ok: true, data })
const failed = (failure: object) => ({ ok: false, failure })

const room = (n: number): RoomTypeListLocalized['roomTypes'][number] => ({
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
  bookingMode: 'INSTANT',
  contact: { address: 'Địa chỉ A' },
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('loadHome', () => {
  it('ghép nội dung công bố với ảnh banner của instance theo locale', async () => {
    pms.getWebsiteContent.mockResolvedValue(ok(fixture('website-content.localized-en')))
    images.heroImage.mockImplementation((slot: string) =>
      slot === 'home' ? { src: '/instance/hero/home.webp' } : { src: '/instance/hero/coast.webp' },
    )
    const state = await loadHome(site, 'en')
    expect(pms.getWebsiteContent).toHaveBeenCalledWith('en', CONTEXT)
    // PMS chưa trả thư viện (bản cũ) thì dải ảnh ẩn; không có ảnh thay thế.
    expect(state.kind === 'ready' && state.content.gallery).toEqual([])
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

  it('dải ảnh lấy bốn ảnh đầu của thư viện đã xuất bản, đúng thứ tự', async () => {
    const content = fixture('website-content.localized-en.gallery')
    const [first] = content.gallery.images
    content.gallery.images = [1, 2, 3, 4, 5].map((n) => ({
      ...first,
      imageId: `b2c3d4e5-0000-4000-8000-00000000000${n}`,
      altText: `Photo ${n}`,
    }))
    content.localization.fallbackFields = ['gallery.images[1].altText']
    pms.getWebsiteContent.mockResolvedValue(ok(content))
    const state = await loadHome(site, 'en')
    expect(state.kind === 'ready' && state.content.gallery.map((image) => image.alt)).toEqual([
      'Photo 1',
      'Photo 2',
      'Photo 3',
      'Photo 4',
    ])
    expect(state.kind === 'ready' && state.content.gallery[1]).toMatchObject({
      src: '/media/gallery/b2c3d4e5-0000-4000-8000-000000000002?v=1&variant=detail',
      lang: 'vi',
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
    const state = await loadRoomHighlights('vi')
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
    pms.getRoomType.mockResolvedValue(
      ok({ ...detail, roomType: { ...detail.roomType, description: '  ' } }),
    )
    const state = await loadRoomHighlights('vi')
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
    const state = await loadRoomHighlights('vi')
    expect(state).toMatchObject({
      kind: 'ready',
      rooms: [{ slug: 'phong-2', description: undefined }, { slug: 'phong-3' }],
    })
    expect(state.kind === 'ready' && state.rooms).toHaveLength(2)
  })

  it('đọc theo ngôn ngữ; tên và mô tả bản gốc mang lang="vi"', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [room(1)] }))
    pms.getRoomType.mockResolvedValue(
      ok({
        ...detail,
        localization: {
          locale: 'en',
          fallbackFields: ['roomType.name', 'roomType.description'],
        },
      }),
    )
    const state = await loadRoomHighlights('en')
    expect(pms.listRoomTypes).toHaveBeenCalledWith('en', CONTEXT)
    expect(pms.getRoomType).toHaveBeenCalledWith('phong-1', 'en', CONTEXT)
    expect(state).toMatchObject({ rooms: [{ nameLang: 'vi', descriptionLang: 'vi' }] })
  })

  it('không phòng công bố ⇒ danh sách rỗng; lỗi danh sách ⇒ error', async () => {
    pms.listRoomTypes.mockResolvedValue(ok({ roomTypes: [] }))
    await expect(loadRoomHighlights('vi')).resolves.toEqual({ kind: 'ready', rooms: [] })
    pms.listRoomTypes.mockResolvedValue(failed({ kind: 'pms-error', code: 'RATE_LIMITED' }))
    await expect(loadRoomHighlights('vi')).resolves.toEqual({ kind: 'error' })
    expect(pms.getRoomType).not.toHaveBeenCalled()
  })
})
