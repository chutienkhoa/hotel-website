// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { galleryImages } from './gallery-images'
import { parseGalleryManifest } from './gallery-manifest'

const entry = (file: string) => ({ file, alt: { vi: `Ảnh ${file}`, en: `Photo ${file}` } })
const manifest = (...files: string[]) => JSON.stringify({ images: files.map(entry) })

const roots: string[] = []
/** Dựng thư mục instance tạm và coi đó là thư mục chạy của website. */
function instance(text: string | undefined, files: string[] = []): void {
  const root = mkdtempSync(join(tmpdir(), 'gallery-'))
  roots.push(root)
  vi.spyOn(process, 'cwd').mockReturnValue(root)
  const directory = join(root, 'public', 'instance', 'gallery')
  mkdirSync(directory, { recursive: true })
  if (text !== undefined) writeFileSync(join(directory, 'gallery.json'), text)
  for (const file of files) writeFileSync(join(directory, file), 'x')
}

afterEach(() => {
  vi.restoreAllMocks()
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('tệp mô tả Hotel Gallery (ADR 020)', () => {
  it('hợp lệ: giữ thứ tự khai báo', () => {
    expect(parseGalleryManifest(manifest('b.webp', 'a.jpg'))?.map((item) => item.file)).toEqual([
      'b.webp',
      'a.jpg',
    ])
  })

  it.each([
    'không phải JSON',
    '[]',
    manifest('../secret.webp'),
    manifest('https://evil.example/a.webp'),
    manifest('sub/a.webp'),
    manifest('a.svg'),
    JSON.stringify({ images: [{ file: 'a.webp' }] }),
    JSON.stringify({ images: [{ file: 'a.webp', alt: { vi: 'Ảnh', en: ' ' } }] }),
    JSON.stringify({ images: [], other: 1 }),
  ])('từ chối %s', (text) => {
    expect(parseGalleryManifest(text)).toBeUndefined()
  })
})

describe('galleryImages', () => {
  it('đường dẫn cùng origin, alt theo locale, bỏ ảnh thiếu tệp', () => {
    instance(manifest('a.webp', 'missing.webp', 'b.webp'), ['a.webp', 'b.webp'])
    expect(galleryImages('en')).toEqual([
      { src: '/instance/gallery/a.webp', alt: 'Photo a.webp' },
      { src: '/instance/gallery/b.webp', alt: 'Photo b.webp' },
    ])
    expect(galleryImages('vi')[0]?.alt).toBe('Ảnh a.webp')
  })

  it('không có tệp mô tả ⇒ rỗng, không cảnh báo', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    instance(undefined)
    expect(galleryImages('vi')).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })

  it('tệp mô tả sai ⇒ rỗng và một cảnh báo không lộ nội dung', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    instance('{"images": "sai"}')
    expect(galleryImages('vi')).toEqual([])
    expect(warn).toHaveBeenCalledWith(JSON.stringify({ event: 'gallery.manifest-invalid' }))
  })
})
