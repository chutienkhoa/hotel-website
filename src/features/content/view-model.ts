// View model công bố của các trang nội dung. Tệp thuần: chỉ import kiểu; template chỉ nhận các kiểu này.

import type { AppLocale } from '@/i18n/locales'
import { fallbackLang, type Localization } from '@/features/localization/content'
import { galleryImageUrl, type GalleryImage } from '@/features/website-config/gallery-view'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'

/** `lang`: chữ đang là bản gốc tiếng Việt vì thiếu bản dịch (UI-02). */
export type Text = { text: string; lang?: AppLocale }

/** Một đặc trưng; `icon` là khóa của PMS, template tự chọn hình. */
export type AboutFeature = {
  icon?: string
  title: string
  titleLang?: AppLocale
  description?: string
  descriptionLang?: AppLocale
}

/** Nội dung trang Giới thiệu do khách sạn quản lý ở PMS (ADR 028). Phần vắng thì trang không dựng. */
export type AboutContent = {
  /** `body` giữ nguyên xuống dòng; dòng trống tách đoạn. */
  story?: { title?: Text; body?: Text; image?: GalleryImage }
  features: AboutFeature[]
  hospitality?: { title?: Text; body?: Text; image?: GalleryImage; commitments: Text[] }
  /** Trích dẫn cuối trang: khẩu hiệu của khách sạn. */
  quote?: Text
}

type PublishedAbout = NonNullable<WebsiteContentLocalizedResponse['about']>

export type AboutSources = {
  /** Vắng khi PMS chưa hỗ trợ trang Giới thiệu: như chưa nhập gì. */
  about: PublishedAbout | undefined
  localization: Localization
  tagline?: string
  taglineLang?: AppLocale
}

export function toAboutContent(sources: AboutSources): AboutContent {
  const { about, localization } = sources
  const lang = (field: string) => fallbackLang(localization, field)
  const text = (value: string | null | undefined, field?: string): Text | undefined => {
    const trimmed = value?.trim()
    if (!trimmed) return undefined
    const own = field ? lang(field) : undefined
    return { text: trimmed, ...(own ? { lang: own } : {}) }
  }
  const image = (
    photo: PublishedAbout['story']['image'] | undefined,
    field: string,
  ): GalleryImage | undefined => {
    if (!photo) return undefined
    const own = lang(field)
    return { src: galleryImageUrl(photo), alt: photo.altText, ...(own ? { lang: own } : {}) }
  }

  const story = about && {
    title: text(about.story.title, 'about.story.title'),
    body: text(about.story.body, 'about.story.body'),
    image: image(about.story.image, 'about.story.image.altText'),
  }
  // Tên trường dự phòng đánh số theo vị trí trong phản hồi, nên gắn `lang` trước khi lọc.
  const features = (about?.features ?? []).flatMap((item, index): AboutFeature[] => {
    const title = item.title.trim()
    if (!title) return []
    const description = item.description?.trim() || undefined
    return [
      {
        icon: item.icon ?? undefined,
        title,
        titleLang: lang(`about.features[${index}].title`),
        description,
        descriptionLang: description ? lang(`about.features[${index}].description`) : undefined,
      },
    ]
  })
  const hospitality = about && {
    title: text(about.hospitality.title, 'about.hospitality.title'),
    body: text(about.hospitality.body, 'about.hospitality.body'),
    image: image(about.hospitality.image, 'about.hospitality.image.altText'),
    commitments: about.hospitality.commitments.flatMap(
      (item, index) => text(item, `about.hospitality.commitments[${index}]`) ?? [],
    ),
  }
  const quote = sources.tagline?.trim()

  return {
    story: story && (story.title || story.body || story.image) ? story : undefined,
    features,
    hospitality:
      hospitality &&
      (hospitality.title ||
        hospitality.body ||
        hospitality.image ||
        hospitality.commitments.length > 0)
        ? hospitality
        : undefined,
    quote: quote ? { text: quote, lang: sources.taglineLang } : undefined,
  }
}

/** Không phần nào và không khẩu hiệu: trang chỉ còn banner và thông báo, `noindex`. */
export function hasAboutContent({ story, features, hospitality, quote }: AboutContent): boolean {
  return Boolean(story || features.length > 0 || hospitality || quote)
}

/** Dòng trống tách đoạn; xuống dòng đơn được giữ trong đoạn. */
export function paragraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
}
