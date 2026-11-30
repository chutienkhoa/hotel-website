import { z } from 'zod'

/**
 * Vị trí ảnh banner và ảnh khối nội dung của một instance (D5-02, DV-16). Ảnh là tài sản triển khai, không
 * phải trường API. `home-location` là ảnh khối vị trí của trang chủ (M01), không phải banner trang Location.
 */
export const HERO_SLOTS = [
  'home',
  'home-location',
  'rooms',
  'gallery',
  'about',
  'location',
  'contact',
  'booking',
  'manage-booking',
] as const
export type HeroSlot = (typeof HERO_SLOTS)[number]

const percent = z.int().min(0).max(100)

const entry = z.strictObject({
  // Tên tệp phẳng trong thư mục hero: không đường dẫn, không URL.
  file: z.string().regex(/^[a-z0-9][a-z0-9-]*\.(?:jpe?g|png|webp)$/),
  /** Thêm lớp sáng sau menu khi ảnh làm chữ menu dưới 4,5:1 (DV-14). */
  headerWash: z.boolean().optional(),
  /** `strong`: lớp tối đậm hơn mockup, dùng khi ảnh làm chữ trên banner dưới 4,5:1 (DV-14). */
  shade: z.enum(['strong']).optional(),
  /** Khung cắt dọc (`object-position` theo %) khi ảnh cao hơn banner; mặc định 50. */
  focusY: percent.optional(),
  /** Khung cắt ngang chỉ ở mobile (dưới 768px), để giữ chủ thể lệch một bên; mặc định 50. */
  mobileFocusX: percent.optional(),
})

const manifest = z.partialRecord(z.enum(HERO_SLOTS), entry)
export type HeroManifest = z.infer<typeof manifest>

/** `undefined` khi tệp mô tả không hợp lệ. */
export function parseHeroManifest(text: string): HeroManifest | undefined {
  try {
    const result = manifest.safeParse(JSON.parse(text))
    return result.success ? result.data : undefined
  } catch {
    return undefined
  }
}
