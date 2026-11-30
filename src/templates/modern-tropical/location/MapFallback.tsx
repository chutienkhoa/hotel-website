import { MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { ExternalLink } from './ExternalLink'

/** Ô bản đồ khi không nhúng được: chưa có địa chỉ nhúng, hoặc bản đồ tải lỗi. Cùng kích thước với bản đồ. */
export function MapFallback({
  message,
  directionsUrl,
  announce = false,
}: {
  message: string
  directionsUrl?: string
  /** Chỉ bật khi khối thay bản đồ sau khi trang đã tải. */
  announce?: boolean
}) {
  const t = useTranslations('location.map')
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
      <MapPin aria-hidden className="size-8 text-primary" strokeWidth={1.4} />
      <p role={announce ? 'status' : undefined} className="text-[15px] leading-[1.6]">
        {message}
      </p>
      {directionsUrl ? (
        <ExternalLink href={directionsUrl} className={buttonClass()}>
          {t('open')}
        </ExternalLink>
      ) : null}
    </div>
  )
}
