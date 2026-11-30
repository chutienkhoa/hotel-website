import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(process.cwd(), 'src')
const theme = readFileSync(join(SRC, 'templates/modern-tropical/theme.css'), 'utf8')

function files(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const full = join(directory, name)
    return statSync(full).isDirectory() ? files(full) : [full]
  })
}

const sources = ['app', 'components', 'features', 'templates']
  .flatMap((name) => files(join(SRC, name)))
  .filter((file) => /\.(tsx?|css)$/.test(file) && !/\.test\.tsx?$/.test(file))

type Rgb = [number, number, number]

function token(name: string): Rgb {
  const value = new RegExp(`--ds-${name}: #([0-9a-f]{6});`).exec(theme)?.[1]
  if (!value) throw new Error(`theme.css thiếu token màu ${name}`)
  return [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16)) as Rgb
}

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((channel) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: Rgb, b: Rgb) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (high + 0.05) / (low + 0.05)
}

describe('token màu (AC-F3-04)', () => {
  it('mã màu chỉ nằm trong theme.css; component và trang dùng tên ngữ nghĩa', () => {
    const offenders = sources
      .filter((file) => !file.endsWith('theme.css'))
      .filter((file) =>
        /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\b(?:rgba?|hsla?|oklch)\(/.test(
          readFileSync(file, 'utf8'),
        ),
      )
    expect(sources.length).toBeGreaterThan(30)
    expect(offenders).toEqual([])
  })

  it('không có dữ liệu mẫu của mockup trong mã hay bản dịch (AC-F3-09)', () => {
    const all = [...sources, ...files(join(process.cwd(), 'messages'))]
    for (const file of all) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/sunset house|phu quoc|phú quốc/i)
    }
  })
})

describe('tương phản WCAG AA của token (DV-07…DV-14)', () => {
  const text: Array<[string, string]> = [
    ['heading', 'bg'],
    ['text', 'bg'],
    ['muted', 'bg'],
    ['muted', 'surface-card'],
    ['eyebrow', 'bg'],
    ['primary', 'bg'],
    ['primary', 'note-bg'],
    ['on-primary', 'primary'],
    ['on-primary', 'primary-hover'],
    ['on-primary', 'danger'],
    ['on-primary', 'danger-strong'],
    ['danger', 'surface-card'],
    ['danger-strong', 'bg'],
    ['on-footer', 'footer'],
    ['on-footer-muted', 'footer'],
    ['heading', 'accent-soft'],
    ['success-fg', 'success-bg'],
    ['warning-fg', 'warning-bg'],
    ['error-fg', 'error-bg'],
    ['neutral-fg', 'neutral-bg'],
    ['info-fg', 'info-bg'],
    ['text', 'note-bg'],
    ['heading', 'band'],
    ['heading', 'band-strong'],
    ['text', 'band-strong'],
    ['muted', 'band'],
    ['eyebrow-strong', 'band-strong'],
  ]

  it.each(text)('chữ %s trên %s đạt 4,5:1', (foreground, background) => {
    expect(contrast(token(foreground), token(background))).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['control-border', 'bg'],
    ['control-border', 'surface-card'],
    ['focus', 'bg'],
    ['focus-on-dark', 'footer'],
  ])('đường viền %s trên %s đạt 3:1', (line, background) => {
    expect(contrast(token(line), token(background))).toBeGreaterThanOrEqual(3)
  })

  const overWhite = (name: string) => {
    const match = new RegExp(`--ds-${name}: rgb\\((\\d+) (\\d+) (\\d+) \\/ ([\\d.]+)\\);`).exec(
      theme,
    )
    if (!match) throw new Error(`theme.css thiếu ${name}`)
    const [r, g, b, alpha] = match.slice(1).map(Number) as [number, number, number, number]
    return [r, g, b].map((c) => c * alpha + 255 * (1 - alpha)) as Rgb
  }

  it('lớp tối đậm đủ cho chữ nhỏ kể cả trên điểm ảnh trắng (DV-14)', () => {
    const behind = overWhite('image-shade-strong')
    expect(contrast(token('on-image'), behind)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('on-image-eyebrow'), behind)).toBeGreaterThanOrEqual(4.5)
  })

  it('vùng chuyển của lớp đậm vẫn đủ 3:1 cho tiêu đề lớn trên điểm ảnh trắng', () => {
    expect(contrast(token('on-image'), overWhite('image-shade-strong-mid'))).toBeGreaterThanOrEqual(
      3,
    )
  })

  it('lớp mặc định theo mockup nhẹ hơn lớp đậm', () => {
    expect(contrast(token('on-image'), overWhite('image-shade'))).toBeLessThan(
      contrast(token('on-image'), overWhite('image-shade-strong')),
    )
  })
})
