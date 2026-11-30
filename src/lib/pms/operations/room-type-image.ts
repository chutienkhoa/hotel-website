import 'server-only'
import { isImageId, isRoomTypeSlug } from '../contract/validator'
import type { PmsRequestContext, PmsResult } from '../result'
import { callImage } from './execute'

/** Ba biến thể công khai (README hợp đồng; `PublicRoomTypeImageService`). Bản gốc không bao giờ ra ngoài. */
export type ImageVariant = 'card' | 'detail' | 'hero'
export const IMAGE_VARIANTS: ImageVariant[] = ['card', 'detail', 'hero']

export type RoomTypeImageRequest = {
  slug: string
  imageId: string
  variant: ImageVariant
  /** `ETag` người gọi đang giữ; khớp thì PMS trả `304`. */
  ifNoneMatch?: string
}

export type RoomTypeImage =
  | {
      status: 200
      /** Luồng byte; lỗi giữa chừng là `PmsStreamError`. Người gọi phải đọc hết hoặc hủy. */
      body: ReadableStream<Uint8Array>
      contentType: 'image/webp'
      etag?: string
    }
  | { status: 304; etag?: string }

/**
 * `GET /room-types/{slug}/images/{imageId}?variant=`. Adapter không cache byte. Header công khai bất biến
 * cho trình duyệt (`public, max-age=31536000, immutable`, URL có `v=contentVersion`) do route ảnh đặt
 * (`features/rooms/image-proxy.ts`, FE-04).
 */
export function getRoomTypeImage(
  request: RoomTypeImageRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<RoomTypeImage>> {
  const { slug } = request
  return readPublicImage(
    'getRoomTypeImage',
    { slug, imageId: request.imageId },
    request,
    isRoomTypeSlug(slug) ? [] : ['slug'],
    context,
  )
}

/** Phần chung của hai đọc ảnh công khai (ảnh loại phòng và ảnh thư viện): cùng biến thể, cùng quy tắc cache. */
export async function readPublicImage(
  operation: 'getRoomTypeImage' | 'getGalleryImage',
  pathParams: Record<string, string>,
  request: { imageId: string; variant: ImageVariant; ifNoneMatch?: string },
  invalidPathFields: string[],
  context: PmsRequestContext,
): Promise<PmsResult<RoomTypeImage>> {
  const { imageId, variant, ifNoneMatch } = request
  const invalidFields = [...invalidPathFields]
  if (!isImageId(imageId)) invalidFields.push('imageId')
  if (!IMAGE_VARIANTS.includes(variant)) invalidFields.push('variant')

  const outcome = await callImage(
    {
      operation,
      pathParams,
      query: { variant },
      headers: ifNoneMatch === undefined ? {} : { ifNoneMatch },
      acceptNotModified: ifNoneMatch !== undefined,
      invalidFields,
    },
    context,
  )
  if (outcome.kind === 'failure') return { ok: false, failure: outcome.failure }
  const { meta } = outcome
  const etag = meta.etag === undefined ? {} : { etag: meta.etag }
  const data: RoomTypeImage =
    outcome.kind === 'success'
      ? { status: 200, body: outcome.data, contentType: 'image/webp', ...etag }
      : { status: 304, ...etag }
  return { ok: true, data, meta }
}
