// View model công bố của trang danh mục và chi tiết loại phòng. Tệp thuần: không import lớp PMS; template chỉ
// nhận các kiểu này. `roomTypeCode` không rời server. `lang`: chữ đang là bản gốc tiếng Việt (UI-02).

import type { AppLocale } from '@/i18n/locales'

export type RoomImage = { src: string; alt: string }

/** Một thẻ phòng: đủ cho thẻ phòng của trang chủ và danh mục. */
export type RoomCardData = {
  slug: string
  name: string
  nameLang?: AppLocale
  capacity: number
  description?: string
  descriptionLang?: AppLocale
  image?: RoomImage
}

/** Danh mục tiện nghi của hợp đồng công khai; mã khác của PMS bị bỏ ở biên. */
const AMENITIES = new Map([
  ['WIFI', 'wifi'],
  ['AIR_CONDITIONING', 'airConditioning'],
  ['PRIVATE_BATHROOM', 'privateBathroom'],
  ['BREAKFAST', 'breakfast'],
  ['BALCONY', 'balcony'],
  ['TV', 'tv'],
  ['MINIBAR', 'minibar'],
  ['SAFE', 'safe'],
  ['HAIR_DRYER', 'hairDryer'],
  ['BATHTUB', 'bathtub'],
  ['WORK_DESK', 'workDesk'],
] as const)

export type AmenityKey = typeof AMENITIES extends Map<string, infer Key> ? Key : never

export function toAmenities(codes: readonly string[]): AmenityKey[] {
  const known: ReadonlyMap<string, AmenityKey> = AMENITIES
  const keys = codes.map((code) => known.get(code))
  return [...new Set(keys.filter((key) => key !== undefined))]
}

export type CatalogRoom = RoomCardData & { amenities: AmenityKey[] }

/** `ready` với danh sách rỗng: không có loại phòng nào công bố. */
export type CatalogState = { kind: 'ready'; rooms: CatalogRoom[] } | { kind: 'error' }

/** `src`: bản lớn cho khung chính; `thumb`: bản nhỏ cho dải ảnh. */
export type RoomPhoto = { id: string; src: string; thumb: string; alt: string }

export type RoomDetail = {
  slug: string
  name: string
  nameLang?: AppLocale
  capacity: number
  /** Mô tả ngắn, cạnh gallery. */
  description?: string
  descriptionLang?: AppLocale
  /** Mô tả chi tiết của tab "Thông tin phòng"; vắng thì tab không lặp lại mô tả ngắn. */
  detailDescription?: string
  detailDescriptionLang?: AppLocale
  /** Diện tích, m². */
  area?: number
  bedType?: string
  bedTypeLang?: AppLocale
  view?: string
  viewLang?: AppLocale
  amenities: AmenityKey[]
  /** Theo `displayOrder` của PMS. */
  photos: RoomPhoto[]
  /** Ảnh mở đầu gallery; 0 khi PMS không đánh dấu ảnh nào. */
  coverIndex: number
  /** Ảnh dùng cho metadata chia sẻ. */
  shareImage?: string
}

export type RoomDetailState =
  { kind: 'ready'; room: RoomDetail } | { kind: 'not-found' } | { kind: 'unavailable' }

/** Phòng khác ở cuối trang chi tiết (M03). Rỗng hoặc đọc lỗi: ẩn cả mục. */
export type MoreRoom = Pick<RoomCardData, 'slug' | 'name' | 'capacity' | 'image'> & {
  area?: number
}

export const MORE_ROOMS_LIMIT = 3

/** Lưới cạnh gallery (M03): tối đa sáu ô, hướng nhìn chiếm một ô khi còn chỗ. */
export const FEATURE_LIMIT = 6

export type RoomFeature =
  { kind: 'amenity'; key: AmenityKey } | { kind: 'view'; text: string; lang?: AppLocale }

export function mainFeatures({ amenities, view, viewLang }: RoomDetail): RoomFeature[] {
  const features: RoomFeature[] = amenities.map((key) => ({ kind: 'amenity', key }))
  if (view) features.push({ kind: 'view', text: view, lang: viewLang })
  return features.slice(0, FEATURE_LIMIT)
}
