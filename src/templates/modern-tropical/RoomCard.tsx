import type { AppLocale } from '@/i18n/locales'
import { ArrowRight, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { Link } from '@/i18n/navigation'

/**
 * Nền thẻ phòng theo M01: ảnh 1,92 : 1, nhãn sức chứa trên ảnh, thân trắng, nút tròn. `footer` là hàng
 * cuối do trang dùng quyết định (hợp đồng danh mục không có giá). Cả thẻ là một liên kết.
 *
 * Rê chuột lên thẻ (kể cả nút tròn): thân đổi nền kem, nút tròn đổi xanh, mũi tên nhích 2px. Chỉ đổi màu và
 * `transform` nên không xê dịch bố cục; Tailwind chỉ áp `hover` trên thiết bị có con trỏ.
 */
export function RoomCard({
  name,
  nameLang,
  href,
  capacity,
  image,
  description,
  descriptionLang,
  footer,
  eagerImage,
}: {
  name: string
  /** `vi`: chữ đang là bản gốc vì thiếu bản dịch (UI-02). */
  nameLang?: AppLocale
  descriptionLang?: AppLocale
  href: string
  capacity: number
  image?: { src: string; alt: string }
  /** Một dòng; dài hơn thì cắt bằng dấu ba chấm (DV-21). */
  description?: string
  footer?: ReactNode
  /** Ảnh nằm trên màn hình đầu (thẻ đầu danh mục): tải ngay. */
  eagerImage?: boolean
}) {
  const t = useTranslations('ui')
  return (
    <article className="group relative cursor-pointer overflow-hidden rounded-image bg-surface-card shadow-panel transition-colors duration-200 focus-within:ring-2 focus-within:ring-primary hover:bg-band">
      <div className="relative">
        <ImageFrame
          src={image?.src}
          alt={image?.alt ?? ''}
          sizes="(min-width: 80rem) 420px, (min-width: 48rem) 50vw, 100vw"
          className="aspect-[1.92/1]"
          eager={eagerImage}
        />
        <p className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-control bg-image-badge px-3 py-1.5 text-sm text-on-image">
          <User aria-hidden className="size-4" />
          {t('guests', { count: capacity })}
        </p>
      </div>
      <div className="px-4 pt-3 pb-4">
        <h3 className="font-body text-lg font-semibold break-words">
          <Link href={href} lang={nameLang} className="cursor-pointer after:absolute after:inset-0">
            {name}
          </Link>
        </h3>
        <div className="mt-1 flex min-h-10 items-end justify-between gap-3">
          <div className="min-w-0 text-[15px] text-muted">
            {description ? (
              <p lang={descriptionLang} className="line-clamp-1 break-words">
                {description}
              </p>
            ) : null}
            {footer ? <div className="mt-1">{footer}</div> : null}
          </div>
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-heading transition-colors duration-200 group-hover:bg-primary group-hover:text-on-primary"
          >
            <ArrowRight className="size-5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  )
}
