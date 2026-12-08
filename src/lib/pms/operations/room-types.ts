import 'server-only'
import type { AppLocale } from '@/i18n/locales'
import type { RoomTypeDetailLocalized as DetailBody } from '../contract/generated/room-type-detail-localized'
import type { RoomTypeListLocalized as ListBody } from '../contract/generated/room-type-list-localized'
import { isRoomTypeSlug } from '../contract/validator'
import { localize, requestLocale, type Localized } from '../localization'
import type { PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

export type RoomTypeCatalog = Localized<ListBody>
export type RoomTypeContent = Localized<DetailBody>

const readList = publishedRead('listRoomTypes', 'room-type-list-localized', () => ({}))

const readDetail = publishedRead('getRoomType', 'room-type-detail-localized', (slug) =>
  isRoomTypeSlug(slug) ? { pathParams: { slug } } : { invalidFields: ['slug'] },
)

/** `GET /room-types?locale=`: các loại phòng đang công bố, theo thứ tự của PMS. Không có giá. */
export async function listRoomTypes(
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<RoomTypeCatalog>> {
  return localize(await readList(requestLocale(locale), '', context), locale)
}

/** `GET /room-types/{slug}?locale=`. Slug không tồn tại hoặc không công bố: `pms-error` `NOT_FOUND`. */
export async function getRoomType(
  slug: string,
  locale: AppLocale,
  context?: PmsRequestContext,
): Promise<PmsResult<RoomTypeContent>> {
  return localize(await readDetail(requestLocale(locale), slug, context), locale)
}
