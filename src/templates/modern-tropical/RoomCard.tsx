import { ArrowRight, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { Link } from '@/i18n/navigation'

/**
 * Nền thẻ phòng theo M01: ảnh 1,92 : 1, nhãn sức chứa trên ảnh, thân trắng, nút tròn. `footer` là hàng
 * cuối do trang dùng quyết định (hợp đồng danh mục không có giá). Cả thẻ là một liên kết.
 */
export function RoomCard({
  name,
  href,
  capacity,
  image,
  footer,
}: {
  name: string
  href: string
  capacity: number
  image?: { src: string; alt: string }
  footer?: ReactNode
}) {
  const t = useTranslations('ui')
  return (
    <article className="relative overflow-hidden rounded-image bg-surface-card shadow-panel focus-within:ring-2 focus-within:ring-primary">
      <div className="relative">
        <ImageFrame
          src={image?.src}
          alt={image?.alt ?? ''}
          sizes="(min-width: 80rem) 420px, (min-width: 48rem) 50vw, 100vw"
          className="aspect-[1.92/1]"
        />
        <p className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-control bg-image-badge px-3 py-1.5 text-sm text-on-image">
          <User aria-hidden className="size-4" />
          {t('guests', { count: capacity })}
        </p>
      </div>
      <div className="px-4 pt-3 pb-4">
        <h3 className="font-body text-lg font-semibold break-words">
          <Link href={href} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <div className="mt-2 flex min-h-10 items-end justify-between gap-3">
          <div className="text-[15px] text-muted">{footer}</div>
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-heading"
          >
            <ArrowRight className="size-5" />
          </span>
        </div>
      </div>
    </article>
  )
}
