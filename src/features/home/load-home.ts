import 'server-only'
import { heroImage } from '@/features/website-config/hero-images'
import { toGalleryPage } from '@/features/website-config/gallery-view'
import type { SiteView } from '@/features/website-config/view-model'
import { loadRoomCard } from '@/features/rooms/load-rooms'
import type { AppLocale } from '@/i18n/messages'
import { getWebsiteContent, listRoomTypes } from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import { ROOM_LIMIT, toHomeContent, type HomeContent, type RoomsState } from './view-model'

export type HomeState = { kind: 'ready'; content: HomeContent } | { kind: 'unavailable' }

/** Nội dung công bố là bắt buộc cho trang chủ: lỗi hay chưa xuất bản đều là tạm gián đoạn (PO-4). */
export async function loadHome(site: SiteView, locale: AppLocale): Promise<HomeState> {
  const result = await getWebsiteContent(locale, await pagePmsContext())
  if (!result.ok) return { kind: 'unavailable' }
  return {
    kind: 'ready',
    content: toHomeContent({
      content: result.data.content,
      localization: result.data.localization,
      tagline: site.tagline,
      taglineLang: site.taglineLang,
      address: site.contact.address,
      heroImage: heroImage('home'),
      locationImageSrc: heroImage('home-location')?.src,
      // Cùng nguồn và cùng thứ tự với trang Thư viện ảnh; trang chủ lấy các ảnh đầu (ADR 026).
      gallery: toGalleryPage(result.data.gallery, result.data.localization).images,
    }),
  }
}

/** Ba loại phòng đầu theo thứ tự PMS. */
export async function loadRoomHighlights(locale: AppLocale): Promise<RoomsState> {
  const list = await listRoomTypes(locale, await pagePmsContext())
  if (!list.ok) return { kind: 'error' }
  const rooms = await Promise.all(
    list.data.roomTypes.slice(0, ROOM_LIMIT).map((room) => loadRoomCard(room, locale)),
  )
  return { kind: 'ready', rooms: rooms.flatMap((room) => (room ? [room.card] : [])) }
}
