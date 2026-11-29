// View model công bố của trang chủ. Tệp thuần: không import lớp PMS; template chỉ nhận các kiểu này.

export type HomeImage = { src: string; alt: string }

export type RoomHighlight = {
  slug: string
  name: string
  capacity: number
  description?: string
  image?: HomeImage
}

/** `ready` với danh sách rỗng: không có loại phòng nào công bố. */
export type RoomsState = { kind: 'ready'; rooms: RoomHighlight[] } | { kind: 'error' }

export type Amenity = { title: string; description?: string }

export type HeroPicture = {
  src: string
  headerWash?: boolean
  strongShade?: boolean
  focusY?: number
  mobileFocusX?: number
}

export type HomeContent = {
  hero: { title: string; description?: string; image?: HeroPicture }
  highlights: string[]
  about?: string
  /**
   * Hợp đồng chưa có tiện nghi cấp khách sạn (backlog PMS), nên luôn rỗng và khối tiện nghi ẩn. Không suy
   * từ `highlights` hay tiện nghi phòng.
   */
  amenities: Amenity[]
  gallery: HomeImage[]
  location?: { address?: string; mapUrl?: string; imageSrc?: string }
}

/** M01: dải điểm nổi bật bốn cột, ba thẻ phòng, bốn ảnh. */
export const HIGHLIGHT_LIMIT = 4
export const ROOM_LIMIT = 3
export const GALLERY_LIMIT = 4

const text = (value: string | null | undefined) => value?.trim() || undefined

/** Chỉ liên kết `https`, không mang thông tin đăng nhập; chuỗi khác không thành liên kết. */
export function safeMapUrl(value: string | null | undefined): string | undefined {
  const raw = text(value)
  if (!raw) return undefined
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch {
    return undefined
  }
}

export type HomeSources = {
  content: {
    heroTitle: string
    aboutText: string | null
    highlights: string[]
    mapUrl: string | null
  }
  tagline?: string
  address?: string
  heroImage?: HeroPicture
  locationImageSrc?: string
  gallery: HomeImage[]
}

export function toHomeContent(sources: HomeSources): HomeContent {
  const { content, address, locationImageSrc } = sources
  const mapUrl = safeMapUrl(content.mapUrl)
  return {
    hero: {
      title: content.heroTitle.trim(),
      description: text(sources.tagline),
      image: sources.heroImage,
    },
    highlights: content.highlights
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, HIGHLIGHT_LIMIT),
    about: text(content.aboutText),
    amenities: [],
    gallery: sources.gallery.slice(0, GALLERY_LIMIT),
    // Không địa chỉ và không đường dẫn bản đồ thì khối vị trí không có gì để nói: ẩn, kể cả khi có ảnh.
    location: address || mapUrl ? { address, mapUrl, imageSrc: locationImageSrc } : undefined,
  }
}
