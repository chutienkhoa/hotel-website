import type { LucideIcon } from 'lucide-react'
import { classNames } from '@/components/ui/class-names'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { GalleryImage } from '@/features/website-config/gallery-view'

/**
 * Ảnh của một cách di chuyển hoặc địa điểm. Khách sạn chưa nhập ảnh thì giữ khung cùng tỉ lệ với hình trang trí,
 * không báo lỗi ảnh; ảnh đã nhập mà tải lỗi thì `ImageFrame` báo như mọi nơi.
 */
export function PhotoFrame({
  image,
  icon: Icon,
  sizes,
  className,
}: {
  image?: GalleryImage
  icon: LucideIcon
  sizes: string
  className: string
}) {
  if (image) {
    return (
      <ImageFrame
        src={image.src}
        alt={image.alt}
        lang={image.lang}
        sizes={sizes}
        className={className}
      />
    )
  }
  return (
    <div
      aria-hidden
      data-photo="none"
      className={classNames('flex items-center justify-center bg-note-bg text-primary', className)}
    >
      <Icon className="size-10 opacity-60" strokeWidth={1.2} />
    </div>
  )
}
