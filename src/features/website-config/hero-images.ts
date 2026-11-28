import 'server-only'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cache } from 'react'
import { parseHeroManifest, type HeroManifest, type HeroSlot } from './hero-manifest'

export type HeroImage = {
  src: string
  headerWash: boolean
  strongShade: boolean
  focusY?: number
  mobileFocusX?: number
}

const readManifest = cache((): HeroManifest => {
  const path = join(process.cwd(), 'public', 'instance', 'hero', 'hero.json')
  if (!existsSync(path)) return {}
  const parsed = parseHeroManifest(readFileSync(path, 'utf8'))
  if (!parsed) console.warn(JSON.stringify({ event: 'hero.manifest-invalid' }))
  return parsed ?? {}
})

/**
 * Ảnh banner của instance cho một vị trí. Không có ảnh thì banner dùng biến thể không ảnh.
 * Tệp phải có lúc build (Next.js chỉ phục vụ `public/` có sẵn); cách đưa vào từng instance thuộc FE-11.
 */
export function heroImage(slot: HeroSlot): HeroImage | undefined {
  const found = readManifest()[slot]
  if (!found) return undefined
  if (!existsSync(join(process.cwd(), 'public', 'instance', 'hero', found.file))) return undefined
  return {
    src: `/instance/hero/${found.file}`,
    headerWash: found.headerWash ?? false,
    strongShade: found.shade === 'strong',
    focusY: found.focusY,
    mobileFocusX: found.mobileFocusX,
  }
}
