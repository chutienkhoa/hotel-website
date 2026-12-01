import 'server-only'
import type { AppLocale } from '@/i18n/messages'
import { getWebsiteContent } from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import { toGalleryPage, type GalleryPage } from './gallery-view'

export type GalleryState = { kind: 'ready'; gallery: GalleryPage } | { kind: 'unavailable' }

/**
 * Thư viện ảnh đã xuất bản, đi cùng nội dung website (ADR 026). Lỗi hay chưa xuất bản là tạm gián đoạn
 * (PO-4); đã xuất bản mà chưa có ảnh là `ready` rỗng. Trong một lần render adapter gộp lời gọi giống nhau.
 */
export async function loadGallery(locale: AppLocale): Promise<GalleryState> {
  const result = await getWebsiteContent(locale, await pagePmsContext())
  if (!result.ok) return { kind: 'unavailable' }
  return {
    kind: 'ready',
    gallery: toGalleryPage(result.data.gallery, result.data.localization),
  }
}
