import 'server-only'
import type { RoomTypeDetail } from '../contract/generated/room-type-detail'
import type { RoomTypeList } from '../contract/generated/room-type-list'
import { isRoomTypeSlug } from '../contract/validator'
import type { PmsRequestContext, PmsResult } from '../result'
import { publishedRead } from './published'

const readList = publishedRead('listRoomTypes', 'room-type-list', () => ({}))

const readDetail = publishedRead('getRoomType', 'room-type-detail', (slug) =>
  isRoomTypeSlug(slug) ? { pathParams: { slug } } : { invalidFields: ['slug'] },
)

/** `GET /room-types`: các loại phòng đang công bố, theo thứ tự của PMS. Không có giá. */
export function listRoomTypes(context?: PmsRequestContext): Promise<PmsResult<RoomTypeList>> {
  return readList('', context)
}

/** `GET /room-types/{slug}`. Slug không tồn tại hoặc không công bố: `pms-error` `NOT_FOUND`. */
export function getRoomType(
  slug: string,
  context?: PmsRequestContext,
): Promise<PmsResult<RoomTypeDetail>> {
  return readDetail(slug, context)
}
