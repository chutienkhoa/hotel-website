import { z } from 'zod'

/**
 * Hotel Gallery của một instance (quyết định PO 2026-11-28, ADR 020): ảnh cấp khách sạn là tài sản triển
 * khai, khai ở `public/instance/gallery/gallery.json`. Ảnh phòng vẫn chỉ lấy từ PMS. Thứ tự trong tệp là
 * thứ tự hiển thị.
 */
const altText = z.string().trim().min(1).max(255)

const entry = z.strictObject({
  // Tên tệp phẳng trong thư mục gallery: không đường dẫn, không URL.
  file: z.string().regex(/^[a-z0-9][a-z0-9-]*\.(?:jpe?g|png|webp)$/),
  alt: z.strictObject({ vi: altText, en: altText }),
})

const manifest = z.strictObject({ images: z.array(entry).max(100) })
export type GalleryEntry = z.infer<typeof entry>

/** `undefined` khi tệp mô tả không hợp lệ. */
export function parseGalleryManifest(text: string): GalleryEntry[] | undefined {
  try {
    const result = manifest.safeParse(JSON.parse(text))
    return result.success ? result.data.images : undefined
  } catch {
    return undefined
  }
}
