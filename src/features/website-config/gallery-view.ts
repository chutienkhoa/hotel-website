// View model công bố của thư viện ảnh khách sạn (ADR 026). Tệp thuần: chỉ import kiểu; template và component
// client chỉ nhận các kiểu này.

import type { AppLocale } from '@/i18n/locales'
import { fallbackLang, type Localization } from '@/features/localization/content'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'

export type GalleryImage = { src: string; alt: string; lang?: AppLocale }

export type GalleryPhoto = GalleryImage & { category?: string }

export type GalleryCategory = { id: string; label: string; lang?: AppLocale }

/** `categories`: chỉ danh mục đang có ảnh, theo thứ tự của PMS; rỗng thì trang không có hàng chip. */
export type GalleryPage = { categories: GalleryCategory[]; images: GalleryPhoto[] }

type PublishedGallery = NonNullable<WebsiteContentLocalizedResponse['gallery']>

/** URL cùng origin: `v` là `contentVersion`, thay ảnh thì `imageId` đổi nên URL đổi. */
export function galleryImageUrl(image: { imageId: string; contentVersion: number }): string {
  const query = new URLSearchParams({ v: String(image.contentVersion), variant: 'detail' })
  return `/media/gallery/${encodeURIComponent(image.imageId)}?${query}`
}

/** `gallery` vắng khi PMS chưa hỗ trợ thư viện: như chưa có ảnh, không dùng ảnh thay thế. */
export function toGalleryPage(
  gallery: PublishedGallery | undefined,
  localization: Localization,
): GalleryPage {
  if (!gallery) return { categories: [], images: [] }
  const declared = new Set(gallery.categories.map((category) => category.id))
  // Tên trường dự phòng đánh số theo vị trí trong phản hồi, nên lấy trước khi lọc.
  const images = gallery.images.map((image, index): GalleryPhoto => {
    const lang = fallbackLang(localization, `gallery.images[${index}].altText`)
    const category = image.categoryId ?? undefined
    return {
      src: galleryImageUrl(image),
      alt: image.altText,
      ...(lang ? { lang } : {}),
      ...(category && declared.has(category) ? { category } : {}),
    }
  })
  const used = new Set(images.map((image) => image.category))
  const categories = gallery.categories
    .map((category, index): GalleryCategory => {
      const lang = fallbackLang(localization, `gallery.categories[${index}].name`)
      return { id: category.id, label: category.name, ...(lang ? { lang } : {}) }
    })
    .filter((category) => used.has(category.id))
  return { categories, images }
}
