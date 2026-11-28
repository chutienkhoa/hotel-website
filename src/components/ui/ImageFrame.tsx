'use client'

import { ImageOff } from 'lucide-react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { classNames } from './class-names'

/**
 * Khung ảnh giữ tỉ lệ (`className` đặt `aspect-*`). Thiếu ảnh hoặc tải lỗi thì hiện khung thay thế cùng
 * kích thước để bố cục không xô lệch. `src` chỉ là đường dẫn cùng origin.
 */
export function ImageFrame({
  src,
  alt,
  sizes,
  className,
}: {
  src?: string
  alt: string
  sizes: string
  className?: string
}) {
  const t = useTranslations('ui')
  const [failed, setFailed] = useState<string>()
  return (
    <div className={classNames('relative overflow-hidden bg-neutral-bg', className)}>
      {src && failed !== src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(src)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-muted">
          <ImageOff aria-hidden className="size-8" strokeWidth={1.5} />
          <span className="sr-only">{t('imageUnavailable')}</span>
        </div>
      )}
    </div>
  )
}
