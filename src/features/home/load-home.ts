import 'server-only'
import { galleryImages } from '@/features/website-config/gallery-images'
import { heroImage } from '@/features/website-config/hero-images'
import type { SiteView } from '@/features/website-config/view-model'
import { fallbackLang } from '@/features/localization/content'
import { roomImageUrl } from '@/features/rooms/image-url'
import type { AppLocale } from '@/i18n/messages'
import {
  getRoomType,
  getWebsiteContent,
  listRoomTypes,
  type RoomTypeListLocalized,
} from '@/lib/pms'
import {
  ROOM_LIMIT,
  toHomeContent,
  type HomeContent,
  type RoomHighlight,
  type RoomsState,
} from './view-model'

export type HomeState = { kind: 'ready'; content: HomeContent } | { kind: 'unavailable' }

/** Nội dung công bố là bắt buộc cho trang chủ: lỗi hay chưa xuất bản đều là tạm gián đoạn (PO-4). */
export async function loadHome(site: SiteView, locale: AppLocale): Promise<HomeState> {
  const result = await getWebsiteContent(locale)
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
      gallery: galleryImages(locale),
    }),
  }
}

type Listed = RoomTypeListLocalized['roomTypes'][number]

/** Thẻ phòng cần thêm `description` ở chi tiết (DV-21). `undefined`: phòng vừa ngừng công bố. */
async function toHighlight(room: Listed, locale: AppLocale): Promise<RoomHighlight | undefined> {
  const detail = await getRoomType(room.slug, locale)
  if (!detail.ok) {
    const { failure } = detail
    if (failure.kind === 'pms-error' && failure.code === 'NOT_FOUND') return undefined
  }
  const cover = room.coverImage
  const description = detail.ok ? detail.data.roomType.description.trim() || undefined : undefined
  return {
    slug: room.slug,
    name: room.name,
    // Danh mục không nói tên nào là bản gốc; chi tiết thì có.
    nameLang: detail.ok ? fallbackLang(detail.data.localization, 'roomType.name') : undefined,
    capacity: room.capacity,
    description,
    descriptionLang:
      detail.ok && description
        ? fallbackLang(detail.data.localization, 'roomType.description')
        : undefined,
    image: cover ? { src: roomImageUrl(room.slug, cover), alt: cover.altText } : undefined,
  }
}

/** Ba loại phòng đầu theo thứ tự PMS. */
export async function loadRoomHighlights(locale: AppLocale): Promise<RoomsState> {
  const list = await listRoomTypes(locale)
  if (!list.ok) return { kind: 'error' }
  const rooms = await Promise.all(
    list.data.roomTypes.slice(0, ROOM_LIMIT).map((room) => toHighlight(room, locale)),
  )
  return { kind: 'ready', rooms: rooms.filter((room) => room !== undefined) }
}
