import 'server-only'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cache } from 'react'
import type { AppLocale } from '@/i18n/messages'
import { parseGalleryManifest, type GalleryEntry } from './gallery-manifest'

export type GalleryImage = { src: string; alt: string }

const readManifest = cache((): GalleryEntry[] => {
  const path = join(process.cwd(), 'public', 'instance', 'gallery', 'gallery.json')
  if (!existsSync(path)) return []
  const parsed = parseGalleryManifest(readFileSync(path, 'utf8'))
  if (!parsed) console.warn(JSON.stringify({ event: 'gallery.manifest-invalid' }))
  return parsed ?? []
})

/**
 * Ảnh gallery của instance theo thứ tự khai báo. Không có tệp mô tả, tệp sai hoặc thiếu ảnh thì bỏ phần
 * tương ứng. Như ảnh banner, tệp phải có lúc build; cách đưa vào từng instance thuộc FE-11.
 */
export function galleryImages(locale: AppLocale): GalleryImage[] {
  return readManifest()
    .filter((entry) => existsSync(join(process.cwd(), 'public', 'instance', 'gallery', entry.file)))
    .map((entry) => ({ src: `/instance/gallery/${entry.file}`, alt: entry.alt[locale] }))
}
