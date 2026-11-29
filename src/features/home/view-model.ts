// View model công bố của trang chủ. Tệp thuần: không import lớp PMS; template chỉ nhận các kiểu này.

import { fallbackLang, type Localization } from '@/features/localization/content'

export type HomeImage = { src: string; alt: string }

/** `lang`: chỉ có khi chữ đang là bản gốc tiếng Việt vì thiếu bản dịch cho ngôn ngữ trang. */
export type RoomHighlight = {
  slug: string
  name: string
  nameLang?: 'vi'
  capacity: number
  description?: string
  descriptionLang?: 'vi'
  image?: HomeImage
}

/** `ready` với danh sách rỗng: không có loại phòng nào công bố. */
export type RoomsState = { kind: 'ready'; rooms: RoomHighlight[] } | { kind: 'error' }

/** Tiện ích cấp khách sạn (UI-03). `icon` là khóa của PMS; template tự chọn hình. */
export type Amenity = {
  icon: string
  title: string
  titleLang?: 'vi'
  description?: string
  descriptionLang?: 'vi'
}

/** Điểm nổi bật: tiêu đề, và icon cùng mô tả ngắn khi PMS đã cấu hình. `icon` là khóa của PMS. */
export type Highlight = {
  text: string
  lang?: 'vi'
  icon?: string
  description?: string
  descriptionLang?: 'vi'
}

export type HeroPicture = {
  src: string
  headerWash?: boolean
  strongShade?: boolean
  focusY?: number
  mobileFocusX?: number
}

export type HomeContent = {
  hero: {
    title: string
    titleLang?: 'vi'
    eyebrow?: string
    eyebrowLang?: 'vi'
    description?: string
    descriptionLang?: 'vi'
    /** Chữ viết tay dưới mô tả; giữ xuống dòng của người nhập (tối đa 2 dòng). */
    slogan?: string
    sloganLang?: 'vi'
    image?: HeroPicture
  }
  highlights: Highlight[]
  about?: string
  aboutLang?: 'vi'
  /** Tiện ích đang hiển thị, theo thứ tự cấu hình, tối đa `AMENITY_LIMIT`; rỗng thì lưới không được dựng. */
  amenities: Amenity[]
  gallery: HomeImage[]
  location?: { address?: string; mapUrl?: string; imageSrc?: string }
}

/** M01: dải điểm nổi bật bốn cột, ba thẻ phòng, bốn ảnh, lưới sáu tiện ích. */
export const HIGHLIGHT_LIMIT = 4
export const ROOM_LIMIT = 3
export const GALLERY_LIMIT = 4
export const AMENITY_LIMIT = 6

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
    heroEyebrow: string | null
    heroSlogan: string | null
    aboutText: string | null
    highlights: string[]
    /** Icon và mô tả theo đúng vị trí của `highlights`; PMS bản chưa có trường này thì vắng. */
    highlightDetails?: readonly { icon: string | null; description: string | null }[]
    amenities: readonly { icon: string; title: string; description: string | null }[]
    mapUrl: string | null
  }
  /** Ngôn ngữ của `content` và các trường đang dùng bản gốc. */
  localization: Localization
  tagline?: string
  taglineLang?: 'vi'
  address?: string
  heroImage?: HeroPicture
  locationImageSrc?: string
  gallery: HomeImage[]
}

export function toHomeContent(sources: HomeSources): HomeContent {
  const { content, localization, address, locationImageSrc } = sources
  const mapUrl = safeMapUrl(content.mapUrl)
  const lang = (field: string) => fallbackLang(localization, field)
  const description = text(sources.tagline)
  const eyebrow = text(content.heroEyebrow)
  const slogan = text(content.heroSlogan)
  const about = text(content.aboutText)
  return {
    hero: {
      title: content.heroTitle.trim(),
      titleLang: lang('heroTitle'),
      eyebrow,
      eyebrowLang: eyebrow ? lang('heroEyebrow') : undefined,
      description,
      descriptionLang: description ? sources.taglineLang : undefined,
      slogan,
      sloganLang: slogan ? lang('heroSlogan') : undefined,
      image: sources.heroImage,
    },
    // Chỉ số của `fallbackFields` là vị trí trong mảng PMS trả, nên gắn `lang` và mô tả trước khi lọc và cắt.
    highlights: content.highlights
      .map((item, index) => {
        const detail = content.highlightDetails?.[index]
        const note = text(detail?.description)
        return {
          text: item.trim(),
          lang: lang(`highlights[${index}]`),
          icon: detail?.icon ?? undefined,
          description: note,
          descriptionLang: note ? lang(`highlightDetails[${index}].description`) : undefined,
        }
      })
      .filter((item) => item.text)
      .slice(0, HIGHLIGHT_LIMIT),
    about,
    aboutLang: about ? lang('aboutText') : undefined,
    amenities: content.amenities
      .map((item, index) => {
        const detail = text(item.description)
        return {
          icon: item.icon,
          title: item.title.trim(),
          titleLang: lang(`amenities[${index}].title`),
          description: detail,
          descriptionLang: detail ? lang(`amenities[${index}].description`) : undefined,
        }
      })
      .filter((item) => item.title)
      .slice(0, AMENITY_LIMIT),
    gallery: sources.gallery.slice(0, GALLERY_LIMIT),
    // Không địa chỉ và không đường dẫn bản đồ thì khối vị trí không có gì để nói: ẩn, kể cả khi có ảnh.
    location: address || mapUrl ? { address, mapUrl, imageSrc: locationImageSrc } : undefined,
  }
}
