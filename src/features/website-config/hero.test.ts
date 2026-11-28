import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { heroImage } from './hero-images'
import { parseHeroManifest } from './hero-manifest'

describe('parseHeroManifest', () => {
  it('nhận các vị trí đã định và tùy chọn lớp sáng', () => {
    const text = JSON.stringify({
      home: { file: 'home.jpg', headerWash: true },
      contact: { file: 'lien-he-2.webp', shade: 'strong' },
      location: { file: 'location.png', focusY: 17, mobileFocusX: 80 },
    })
    expect(parseHeroManifest(text)).toEqual({
      home: { file: 'home.jpg', headerWash: true },
      contact: { file: 'lien-he-2.webp', shade: 'strong' },
      location: { file: 'location.png', focusY: 17, mobileFocusX: 80 },
    })
  })

  it('từ chối đường dẫn, URL, phần mở rộng lạ, vị trí và khóa không biết, JSON hỏng', () => {
    const invalid = [
      '{"home":{"file":"../secret.jpg"}}',
      '{"home":{"file":"a/b.jpg"}}',
      '{"home":{"file":"https://x.invalid/a.jpg"}}',
      '{"home":{"file":".env.jpg"}}',
      '{"home":{"file":"a.svg"}}',
      '{"home":{"file":"a.jpg","url":"x"}}',
      '{"home":{"file":"a.jpg","shade":"none"}}',
      '{"home":{"file":"a.jpg","focusY":101}}',
      '{"home":{"file":"a.jpg","focusY":-1}}',
      '{"home":{"file":"a.jpg","focusY":17.5}}',
      '{"home":{"file":"a.jpg","focusY":"17%"}}',
      '{"home":{"file":"a.jpg","mobileFocusX":101}}',
      '{"home":{"file":"a.jpg","mobileFocusX":-1}}',
      '{"home":{"file":"a.jpg","focusX":80}}',
      '{"spa":{"file":"a.jpg"}}',
      '[]',
      'not json',
    ]
    for (const text of invalid) expect(parseHeroManifest(text), text).toBeUndefined()
  })
})

describe('heroImage', () => {
  let root: string
  let directory: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'hero-'))
    directory = join(root, 'public', 'instance', 'hero')
    vi.spyOn(process, 'cwd').mockReturnValue(root)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    rmSync(root, { recursive: true, force: true })
  })

  const publish = (manifest: string, files: string[] = []) => {
    mkdirSync(directory, { recursive: true })
    writeFileSync(join(directory, 'hero.json'), manifest)
    for (const file of files) writeFileSync(join(directory, file), 'x')
  }

  it('không có thư mục instance ⇒ banner không ảnh', () => {
    expect(heroImage('home')).toBeUndefined()
  })

  it('trả đường dẫn cùng origin khi tệp có thật', () => {
    publish('{"home":{"file":"home.jpg","headerWash":true}}', ['home.jpg'])
    expect(heroImage('home')).toEqual({
      src: '/instance/hero/home.jpg',
      headerWash: true,
      strongShade: false,
    })
    expect(heroImage('contact')).toBeUndefined()
  })

  it('chuyển khung cắt đã khai tới banner', () => {
    publish('{"location":{"file":"location.webp","focusY":17,"mobileFocusX":80}}', [
      'location.webp',
    ])
    expect(heroImage('location')).toMatchObject({ focusY: 17, mobileFocusX: 80 })
  })

  it('khai báo tệp không tồn tại ⇒ không ảnh', () => {
    publish('{"home":{"file":"home.jpg"}}')
    expect(heroImage('home')).toBeUndefined()
  })

  it('tệp mô tả sai ⇒ không ảnh và ghi cảnh báo vận hành', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    publish('{"home":{"file":"../x.jpg"}}', ['home.jpg'])
    expect(heroImage('home')).toBeUndefined()
    expect(warn).toHaveBeenCalledWith(JSON.stringify({ event: 'hero.manifest-invalid' }))
  })
})
