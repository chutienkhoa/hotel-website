// View model công bố của trang Vị trí (ADR 029). Tệp thuần: chỉ import kiểu và hàm thuần; template và component
// client chỉ nhận các kiểu này. Địa chỉ, điện thoại, email lấy từ `site-config`, không nằm ở đây.

import { safeMapUrl } from '@/features/home/view-model'
import type { AppLocale } from '@/i18n/locales'
import { fallbackLang, type Localization } from '@/features/localization/content'
import { galleryImageUrl, type GalleryImage } from '@/features/website-config/gallery-view'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'
import type { Text } from './view-model'

const EMBED_PREFIX = 'https://www.google.com/maps/embed?pb='
const EMBED_LIMIT = 2048

export type TravelTime = { from: number; to?: number }

/** `type`: khóa phương tiện của PMS, template tự chọn hình. Khoảng cách, thời gian do khách sạn nhập. */
export type LocationRoute = {
  type: string
  title: Text
  description?: Text
  origin?: Text
  distanceKm?: number
  duration?: TravelTime
  image?: GalleryImage
}

export type LocationAttraction = {
  name: Text
  description?: Text
  distanceKm?: number
  image?: GalleryImage
}

/** Phần vắng thì trang không dựng; không có nội dung thay thế. */
export type LocationContent = {
  intro: { title?: Text; body?: Text }
  /** Chỉ địa chỉ nhúng Google Maps hợp lệ. */
  mapEmbedUrl?: string
  /** `mapUrl` đã công bố, mở ở thẻ mới. */
  directionsUrl?: string
  routes: LocationRoute[]
  attractions: LocationAttraction[]
  /** Chỉ có khi có tiêu đề hoặc nội dung. */
  closing?: { title?: Text; body?: Text; image?: GalleryImage }
}

type PublishedLocation = NonNullable<WebsiteContentLocalizedResponse['location']>

/**
 * Địa chỉ nhúng đi thẳng vào `src` của iframe, nên website kiểm lại dù PMS đã kiểm: đúng
 * `https://www.google.com/maps/embed?pb=…`, một tham số, không gì thêm.
 */
export function safeMapEmbedUrl(value: string | null | undefined): string | undefined {
  if (!value || value.length > EMBED_LIMIT || !value.startsWith(EMBED_PREFIX)) return undefined
  const parameter = value.slice(EMBED_PREFIX.length)
  return /^[^&#\s<>"'\\]+$/.test(parameter) ? value : undefined
}

/**
 * Địa chỉ nhúng đóng cứng ngôn ngữ của bản đồ (`!3m2!1svi!2s…`) theo ngôn ngữ Google Maps lúc khách sạn sao chép, nên
 * thay hai đoạn đó bằng ngôn ngữ của trang. Phần còn lại giữ nguyên; địa chỉ không có đoạn này thì không đổi.
 */
export function localizedMapEmbedUrl(url: string, locale: AppLocale): string {
  return url.replace(/(![35]m2!1s)[A-Za-z]{2}(?:-[A-Za-z]{2})?(?=!2s)/g, `$1${locale}`)
}

export type LocationSources = {
  /** Vắng khi PMS không trả khối `location`: như chưa nhập gì. */
  location: PublishedLocation | undefined
  localization: Localization
  mapUrl: string | null | undefined
}

export function toLocationContent(sources: LocationSources): LocationContent {
  const { location, localization, mapUrl } = sources
  const text = (value: string | null | undefined, field: string): Text | undefined => {
    const trimmed = value?.trim()
    if (!trimmed) return undefined
    const lang = fallbackLang(localization, field)
    return { text: trimmed, ...(lang ? { lang } : {}) }
  }
  const image = (
    photo: PublishedLocation['closing']['image'] | undefined,
    field: string,
  ): GalleryImage | undefined => {
    if (!photo) return undefined
    const lang = fallbackLang(localization, field)
    return { src: galleryImageUrl(photo), alt: photo.altText, ...(lang ? { lang } : {}) }
  }

  // Tên trường dự phòng đánh số theo vị trí trong phản hồi, nên gắn `lang` trước khi lọc.
  const routes = (location?.routes ?? []).flatMap((route, index): LocationRoute[] => {
    const field = `location.routes[${index}]`
    const title = text(route.title, `${field}.title`)
    if (!title) return []
    const time = route.durationMinutes
    return [
      {
        type: route.type,
        title,
        description: text(route.description, `${field}.description`),
        origin: text(route.origin, `${field}.origin`),
        distanceKm: route.distanceKm ?? undefined,
        duration: time ? { from: time.from, ...(time.to ? { to: time.to } : {}) } : undefined,
        image: image(route.image, `${field}.image.altText`),
      },
    ]
  })
  const attractions = (location?.attractions ?? []).flatMap(
    (place, index): LocationAttraction[] => {
      const field = `location.attractions[${index}]`
      const name = text(place.name, `${field}.name`)
      if (!name) return []
      return [
        {
          name,
          description: text(place.description, `${field}.description`),
          distanceKm: place.distanceKm ?? undefined,
          image: image(place.image, `${field}.image.altText`),
        },
      ]
    },
  )
  const closing = location && {
    title: text(location.closing.title, 'location.closing.title'),
    body: text(location.closing.body, 'location.closing.body'),
    image: image(location.closing.image, 'location.closing.image.altText'),
  }

  const embed = safeMapEmbedUrl(location?.mapEmbedUrl)

  return {
    intro: {
      title: text(location?.intro.title, 'location.intro.title'),
      body: text(location?.intro.body, 'location.intro.body'),
    },
    mapEmbedUrl: embed && localizedMapEmbedUrl(embed, localization.locale),
    directionsUrl: safeMapUrl(mapUrl),
    routes,
    attractions,
    closing: closing && (closing.title || closing.body) ? closing : undefined,
  }
}
