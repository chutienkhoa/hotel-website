import 'server-only'
import type { RoomTypeDetailLocalized } from '../contract/generated/room-type-detail-localized'
import type { RoomTypeListLocalized } from '../contract/generated/room-type-list-localized'
import { isRoomTypeSlug } from '../contract/validator'
import type { ContentLocale, PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

const readList = publishedRead('listRoomTypes', 'room-type-list-localized', () => ({}))

const readDetail = publishedRead('getRoomType', 'room-type-detail-localized', (slug) =>
  isRoomTypeSlug(slug) ? { pathParams: { slug } } : { invalidFields: ['slug'] },
)

/** `GET /room-types?locale=`: các loại phòng đang công bố, theo thứ tự của PMS. Không có giá. */
export function listRoomTypes(
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<RoomTypeListLocalized>> {
  return readList(locale, '', context)
}

/** `GET /room-types/{slug}?locale=`. Slug không tồn tại hoặc không công bố: `pms-error` `NOT_FOUND`. */
export function getRoomType(
  slug: string,
  locale: ContentLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<RoomTypeDetailLocalized>> {
  return readDetail(locale, slug, context)
}
