// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture } from '../../../e2e/support/pms-contract'
import { galleryImageUrl, toGalleryPage } from './gallery-view'
import { loadGallery } from './load-gallery'

const pms = vi.hoisted(() => ({ getWebsiteContent: vi.fn() }))
vi.mock('@/lib/pms', () => pms)
// Địa chỉ khách của request đang dựng trang: loader phải đưa nó vào mọi lời gọi PMS (AC-F6-21).
const CONTEXT = vi.hoisted(() => ({ clientIp: '203.0.113.7' }))
vi.mock('@/lib/request/pms-context', () => ({ pagePmsContext: async () => CONTEXT }))

const published = () => fixture('website-content.localized-en.gallery')

beforeEach(() => {
  vi.resetAllMocks()
})

describe('toGalleryPage (thư viện từ PMS, ADR 026)', () => {
  it('URL cùng origin theo contentVersion, giữ thứ tự, danh mục và mô tả theo locale', () => {
    const { gallery, localization } = published()
    expect(toGalleryPage(gallery, localization)).toEqual({
      categories: [
        { id: 'c-resort', label: 'Resort' },
        { id: 'c-pool', label: 'Pool' },
      ],
      images: [
        {
          src: '/media/gallery/b2c3d4e5-0000-4000-8000-000000000001?v=1&variant=detail',
          alt: 'Pool between the house and the palm trees',
          category: 'c-resort',
        },
        {
          src: '/media/gallery/b2c3d4e5-0000-4000-8000-000000000002?v=1&variant=detail',
          alt: 'Ghế nằm bên hồ bơi nhìn ra biển',
          lang: 'vi',
          category: 'c-pool',
        },
        {
          src: '/media/gallery/b2c3d4e5-0000-4000-8000-000000000003?v=1&variant=detail',
          alt: 'White frangipani flowers',
        },
      ],
    })
  })

  it('chỉ danh mục đang có ảnh; tên dự phòng mang lang theo vị trí trong phản hồi', () => {
    const { gallery, localization } = published()
    gallery.images = [{ ...gallery.images[0], categoryId: 'c-beach' }]
    expect(toGalleryPage(gallery, localization).categories).toEqual([
      { id: 'c-beach', label: 'Biển', lang: 'vi' },
    ])
  })

  it('ảnh trỏ tới danh mục không có trong phản hồi thì coi như chưa phân loại', () => {
    const { gallery, localization } = published()
    gallery.images = [{ ...gallery.images[0], categoryId: 'c-missing' }]
    const page = toGalleryPage(gallery, localization)
    expect(page.categories).toEqual([])
    expect(page.images[0]).not.toHaveProperty('category')
  })

  it('PMS không trả thư viện ⇒ rỗng, không có ảnh thay thế', () => {
    expect(toGalleryPage(undefined, published().localization)).toEqual({
      categories: [],
      images: [],
    })
  })

  it('thay ảnh là imageId mới nên URL mới', () => {
    expect(galleryImageUrl({ imageId: 'a', contentVersion: 1 })).not.toBe(
      galleryImageUrl({ imageId: 'b', contentVersion: 1 }),
    )
  })
})

describe('loadGallery', () => {
  it('đã xuất bản ⇒ ready, kể cả khi chưa có ảnh', async () => {
    pms.getWebsiteContent.mockResolvedValue({
      ok: true,
      data: fixture('website-content.localized-vi'),
    })
    await expect(loadGallery('vi')).resolves.toEqual({
      kind: 'ready',
      gallery: { categories: [], images: [] },
    })
    expect(pms.getWebsiteContent).toHaveBeenCalledWith('vi', CONTEXT)
  })

  it.each([
    { kind: 'pms-error', code: 'NOT_FOUND' },
    { kind: 'pms-error', code: 'RATE_LIMITED' },
    { kind: 'transport', reason: 'timeout' },
  ])('lỗi %o ⇒ tạm gián đoạn', async (failure) => {
    pms.getWebsiteContent.mockResolvedValue({ ok: false, failure })
    await expect(loadGallery('vi')).resolves.toEqual({ kind: 'unavailable' })
  })
})
