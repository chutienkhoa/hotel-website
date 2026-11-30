import 'server-only'
import type { PmsRequestContext, PmsResult } from '../result'
import { readPublicImage, type ImageVariant, type RoomTypeImage } from './room-type-image'

export type GalleryImageRequest = {
  imageId: string
  variant: ImageVariant
  /** `ETag` người gọi đang giữ; khớp thì PMS trả `304`. */
  ifNoneMatch?: string
}

/**
 * `GET /gallery/images/{imageId}?variant=` (ADR 026): ảnh của thư viện đã xuất bản. Ảnh chỉ còn trong bản
 * nháp hoặc đã gỡ trả `404`. Adapter không cache byte.
 */
export function getGalleryImage(
  request: GalleryImageRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<RoomTypeImage>> {
  return readPublicImage('getGalleryImage', { imageId: request.imageId }, request, [], context)
}
