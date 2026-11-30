import 'server-only'
import { servePublicImage } from '@/features/rooms/image-proxy'
import { getGalleryImage } from '@/lib/pms'

/** Ảnh thư viện cùng origin (ADR 026), cùng quy tắc cache với ảnh phòng: URL mang `v` nên bất biến. */
export function serveGalleryImage(request: Request, imageId: string): Promise<Response> {
  return servePublicImage(request, (image, options) =>
    getGalleryImage({ imageId, ...image }, options),
  )
}
