'use client'

import { useTranslations } from 'next-intl'
import { useState, type CSSProperties } from 'react'
import { Chip } from '@/components/ui/Chip'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { GalleryPage } from '@/features/website-config/gallery-view'

/**
 * Chu kỳ 12 ảnh theo bốn hàng của M10: bề rộng tương đối của ba cột và chiều cao hàng so với bề rộng lưới.
 */
const ROWS = [
  { widths: [416, 319, 197], height: 240 / 951 },
  { widths: [288, 356, 288], height: 200 / 951 },
  { widths: [263, 329, 338], height: 198 / 951 },
  { widths: [300, 344, 288], height: 170 / 951 },
] as const

/** Phần bề rộng và tỉ lệ khung của ô thứ `index`; chỉ áp dụng từ desktop (`theme.css`). */
function tile(index: number): CSSProperties {
  const row = ROWS[Math.floor(index / 3) % ROWS.length] ?? ROWS[0]
  const share = (row.widths[index % 3] ?? 1) / row.widths.reduce((sum, width) => sum + width, 0)
  return { '--mt-share': share, '--mt-ratio': share / row.height } as CSSProperties
}

/**
 * Chip lọc và lưới ảnh ghép (M10). Lọc ngay trên trang, không tải lại, không gọi mạng; tập đã lọc giữ chu kỳ
 * bố cục và hàng cuối thiếu ảnh căn trái. Ảnh không bấm được.
 */
export function GalleryMosaic({ categories, images }: GalleryPage) {
  const t = useTranslations('gallery')
  const [selected, setSelected] = useState<string>()
  const shown = selected ? images.filter((image) => image.category === selected) : images
  return (
    <>
      {categories.length > 0 ? (
        <div
          role="group"
          aria-label={t('filterLabel')}
          className="mt-7 flex flex-wrap justify-center gap-3 xl:mt-12 xl:gap-6"
        >
          <Chip selected={selected === undefined} onClick={() => setSelected(undefined)}>
            {t('all')}
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.id}
              selected={selected === category.id}
              onClick={() => setSelected(category.id)}
            >
              <span lang={category.lang}>{category.label}</span>
            </Chip>
          ))}
        </div>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {t('count', { count: shown.length })}
      </p>
      <ul className="mt-mosaic mt-7 xl:mt-12">
        {shown.map((image, index) => (
          <li key={image.src} style={tile(index)}>
            <ImageFrame
              src={image.src}
              alt={image.alt}
              lang={image.lang}
              sizes="(min-width: 80rem) 600px, (min-width: 48rem) 50vw, 100vw"
              className="size-full rounded-panel"
              // Hàng đầu thấy được ngay trên màn hình desktop.
              eager={index < 3}
            />
          </li>
        ))}
      </ul>
    </>
  )
}
