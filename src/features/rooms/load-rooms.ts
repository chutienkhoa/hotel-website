import 'server-only'
import { fallbackLang } from '@/features/localization/content'
import type { AppLocale } from '@/i18n/messages'
import {
  getRoomType,
  listRoomTypes,
  type RoomTypeDetailLocalized,
  type RoomTypeListLocalized,
} from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import { roomImageUrl } from './image-url'
import {
  MORE_ROOMS_LIMIT,
  toAmenities,
  type CatalogState,
  type MoreRoom,
  type RoomCardData,
  type RoomDetail,
  type RoomDetailState,
} from './view-model'

type Listed = RoomTypeListLocalized['roomTypes'][number]

function cardImage(room: Listed) {
  const cover = room.coverImage
  return cover ? { src: roomImageUrl(room.slug, cover), alt: cover.altText } : undefined
}

/**
 * Thẻ phòng cần thêm `description` ở chi tiết (DV-21). `undefined`: phòng vừa ngừng công bố. Chi tiết lỗi
 * khác thì thẻ chỉ thiếu phần đọc từ chi tiết.
 */
export async function loadRoomCard(
  room: Listed,
  locale: AppLocale,
): Promise<{ card: RoomCardData; amenities: string[] } | undefined> {
  const detail = await getRoomType(room.slug, locale, await pagePmsContext())
  if (!detail.ok) {
    const { failure } = detail
    if (failure.kind === 'pms-error' && failure.code === 'NOT_FOUND') return undefined
  }
  const description = detail.ok ? detail.data.roomType.description.trim() || undefined : undefined
  return {
    card: {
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
      image: cardImage(room),
    },
    amenities: detail.ok ? detail.data.roomType.amenities : [],
  }
}

/** Mọi loại phòng công bố theo thứ tự PMS (một lời gọi danh sách và một lời gọi chi tiết mỗi phòng). */
export async function loadCatalog(locale: AppLocale): Promise<CatalogState> {
  const list = await listRoomTypes(locale, await pagePmsContext())
  if (!list.ok) return { kind: 'error' }
  const rooms = await Promise.all(list.data.roomTypes.map((room) => loadRoomCard(room, locale)))
  return {
    kind: 'ready',
    rooms: rooms
      .filter((room) => room !== undefined)
      .map(({ card, amenities }) => ({ ...card, amenities: toAmenities(amenities) })),
  }
}

function toRoomDetail({ roomType, localization }: RoomTypeDetailLocalized): RoomDetail {
  const gallery = [...roomType.gallery].sort((a, b) => a.displayOrder - b.displayOrder)
  const coverIndex = Math.max(
    0,
    gallery.findIndex((image) => image.isCover),
  )
  const cover = gallery[coverIndex]
  // Trường của phiên bản PMS mới là tùy chọn trong hợp đồng; vắng hoặc rỗng đều là "chưa cấu hình".
  const text = (value: string | undefined, field: string) => {
    const trimmed = value?.trim() || undefined
    return { value: trimmed, lang: trimmed ? fallbackLang(localization, field) : undefined }
  }
  const description = text(roomType.description, 'roomType.description')
  const detailDescription = text(roomType.detailDescription, 'roomType.detailDescription')
  const bedType = text(roomType.bedType, 'roomType.bedType')
  const view = text(roomType.view, 'roomType.view')
  return {
    slug: roomType.slug,
    name: roomType.name,
    nameLang: fallbackLang(localization, 'roomType.name'),
    capacity: roomType.capacity,
    description: description.value,
    descriptionLang: description.lang,
    detailDescription: detailDescription.value,
    detailDescriptionLang: detailDescription.lang,
    area: roomType.areaSqm ?? undefined,
    bedType: bedType.value,
    bedTypeLang: bedType.lang,
    view: view.value,
    viewLang: view.lang,
    amenities: toAmenities(roomType.amenities),
    photos: gallery.map((image) => ({
      id: image.imageId,
      src: roomImageUrl(roomType.slug, image, 'detail'),
      thumb: roomImageUrl(roomType.slug, image),
      alt: image.altText,
    })),
    coverIndex,
    shareImage: cover ? roomImageUrl(roomType.slug, cover, 'hero') : undefined,
  }
}

/** Không tồn tại, không công bố hay slug sai mẫu đều là một kết quả: không tìm thấy (AC-02). */
export async function loadRoom(slug: string, locale: AppLocale): Promise<RoomDetailState> {
  const result = await getRoomType(slug, locale, await pagePmsContext())
  if (result.ok) return { kind: 'ready', room: toRoomDetail(result.data) }
  const { failure } = result
  const missing =
    failure.kind === 'invalid-request' ||
    (failure.kind === 'pms-error' && failure.code === 'NOT_FOUND')
  return { kind: missing ? 'not-found' : 'unavailable' }
}

/** Số loại phòng tối đa được đọc mô tả cho trang đặt phòng: URL do khách sửa được, không nhân lời gọi PMS vô hạn. */
const DESCRIBED_ROOMS_LIMIT = 5

/**
 * Mô tả (theo ngôn ngữ trang) của các phòng đang đặt: một lời gọi chi tiết mỗi loại phòng. Đọc không được thì chỉ
 * thiếu mô tả của phòng đó.
 */
export async function loadRoomDescriptions(slugs: readonly string[], locale: AppLocale) {
  const rooms = await Promise.all(
    slugs.slice(0, DESCRIBED_ROOMS_LIMIT).map((slug) => loadRoom(slug, locale)),
  )
  return Object.fromEntries(
    rooms.flatMap((result) => {
      if (result.kind !== 'ready') return []
      const { slug, description, descriptionLang } = result.room
      return description ? [[slug, { description, descriptionLang }]] : []
    }),
  )
}

/** Tối đa ba loại phòng khác, theo thứ tự PMS; chỉ cần danh sách. */
export async function loadMoreRooms(slug: string, locale: AppLocale): Promise<MoreRoom[]> {
  const list = await listRoomTypes(locale, await pagePmsContext())
  if (!list.ok) return []
  return list.data.roomTypes
    .filter((room) => room.slug !== slug)
    .slice(0, MORE_ROOMS_LIMIT)
    .map((room) => ({
      slug: room.slug,
      name: room.name,
      capacity: room.capacity,
      area: room.areaSqm ?? undefined,
      image: cardImage(room),
    }))
}
