import 'server-only'
import { galleryImages } from '@/features/website-config/gallery-images'
import { heroImage } from '@/features/website-config/hero-images'
import type { SiteView } from '@/features/website-config/view-model'
import { roomImageUrl } from '@/features/rooms/image-url'
import type { AppLocale } from '@/i18n/messages'
import { getRoomType, getWebsiteContent, listRoomTypes, type RoomTypeList } from '@/lib/pms'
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
  const result = await getWebsiteContent()
  if (!result.ok) return { kind: 'unavailable' }
  return {
    kind: 'ready',
    content: toHomeContent({
      content: result.data.content,
      tagline: site.tagline,
      address: site.contact.address,
      heroImage: heroImage('home'),
      locationImageSrc: heroImage('home-location')?.src,
      gallery: galleryImages(locale),
    }),
  }
}

type Listed = RoomTypeList['roomTypes'][number]

/** Thẻ phòng cần thêm `description` ở chi tiết (DV-21). `undefined`: phòng vừa ngừng công bố. */
async function toHighlight(room: Listed): Promise<RoomHighlight | undefined> {
  const detail = await getRoomType(room.slug)
  if (!detail.ok) {
    const { failure } = detail
    if (failure.kind === 'pms-error' && failure.code === 'NOT_FOUND') return undefined
  }
  const cover = room.coverImage
  return {
    slug: room.slug,
    name: room.name,
    capacity: room.capacity,
    description: detail.ok ? detail.data.roomType.description.trim() || undefined : undefined,
    image: cover ? { src: roomImageUrl(room.slug, cover), alt: cover.altText } : undefined,
  }
}

/** Ba loại phòng đầu theo thứ tự PMS. */
export async function loadRoomHighlights(): Promise<RoomsState> {
  const list = await listRoomTypes()
  if (!list.ok) return { kind: 'error' }
  const rooms = await Promise.all(list.data.roomTypes.slice(0, ROOM_LIMIT).map(toHighlight))
  return { kind: 'ready', rooms: rooms.filter((room) => room !== undefined) }
}
