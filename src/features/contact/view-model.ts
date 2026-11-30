// View model công bố của trang Liên hệ (ADR 030). Tệp thuần: chỉ import kiểu và hàm thuần; template và component
// client chỉ nhận các kiểu này. Địa chỉ, điện thoại, email lấy từ `site-config`, không nằm ở đây.

import { safeMapUrl } from '@/features/home/view-model'
import { fallbackLang, type Localization } from '@/features/localization/content'
import type { Text } from '@/features/content/view-model'
import { galleryImageUrl, type GalleryImage } from '@/features/website-config/gallery-view'
import type { WebsiteContentLocalizedResponse } from '@/lib/pms'

/** Một mục hỗ trợ khách; `icon` là khóa của PMS, template tự chọn hình. */
export type SupportItem = { icon?: string; title: Text; description?: Text }

/** Phần vắng thì trang không dựng; không có nội dung thay thế. */
export type ContactContent = {
  intro: { title?: Text; body?: Text }
  image?: GalleryImage
  receptionHours?: Text
  /** `mapUrl` đã công bố: địa chỉ thành liên kết mở bản đồ. */
  mapUrl?: string
  features: SupportItem[]
  /** Chỉ `true` khi PMS nói biểu mẫu đang nhận được lời nhắn. */
  inquiryAvailable: boolean
  /** Chính sách quyền riêng tư đã công bố: biểu mẫu mới dẫn tới trang đó (ADR 031). */
  privacyPublished: boolean
}

export type ContactSources = {
  /** Vắng khi PMS không trả khối `contact`: như chưa nhập gì và biểu mẫu tắt. */
  contact: WebsiteContentLocalizedResponse['contact']
  localization: Localization
  receptionHours: string | null | undefined
  mapUrl: string | null | undefined
  privacyText: string | null | undefined
}

export function toContactContent(sources: ContactSources): ContactContent {
  const { contact, localization } = sources
  const text = (value: string | null | undefined, field: string): Text | undefined => {
    const trimmed = value?.trim()
    if (!trimmed) return undefined
    const lang = fallbackLang(localization, field)
    return { text: trimmed, ...(lang ? { lang } : {}) }
  }
  const photo = contact?.image
  const photoLang = fallbackLang(localization, 'contact.image.altText')
  // Tên trường dự phòng đánh số theo vị trí trong phản hồi, nên gắn `lang` trước khi lọc.
  const features = (contact?.features ?? []).flatMap((item, index): SupportItem[] => {
    const field = `contact.features[${index}]`
    const title = text(item.title, `${field}.title`)
    if (!title) return []
    return [
      {
        icon: item.icon ?? undefined,
        title,
        description: text(item.description, `${field}.description`),
      },
    ]
  })
  return {
    intro: {
      title: text(contact?.intro.title, 'contact.intro.title'),
      body: text(contact?.intro.body, 'contact.intro.body'),
    },
    image: photo
      ? {
          src: galleryImageUrl(photo),
          alt: photo.altText,
          ...(photoLang ? { lang: photoLang } : {}),
        }
      : undefined,
    receptionHours: text(sources.receptionHours, 'receptionHours'),
    mapUrl: safeMapUrl(sources.mapUrl),
    features,
    inquiryAvailable: contact?.inquiryAvailable === true,
    privacyPublished: Boolean(sources.privacyText?.trim()),
  }
}
