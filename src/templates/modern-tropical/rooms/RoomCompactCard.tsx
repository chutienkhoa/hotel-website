import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ImageFrame } from '@/components/ui/ImageFrame'
import type { MoreRoom } from '@/features/rooms/view-model'
import { Link } from '@/i18n/navigation'
import { RoomFacts } from './RoomFacts'

/** Thẻ ngang của "Explore More Rooms" (M03): cùng nền, rê chuột và nút tròn với `RoomCard`; không giá. */
export function RoomCompactCard({ room }: { room: MoreRoom }) {
  const t = useTranslations('rooms.catalog')
  return (
    <article className="group relative flex h-full cursor-pointer overflow-hidden rounded-image border border-border-soft bg-surface-card transition-colors duration-200 focus-within:ring-2 focus-within:ring-primary hover:bg-band">
      <ImageFrame
        src={room.image?.src}
        alt={room.image?.alt ?? ''}
        sizes="(min-width: 80rem) 180px, 40vw"
        className="my-1.5 ml-1.5 aspect-[1.6/1] w-2/5 shrink-0 self-center rounded-image"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-3 pr-3 pl-4">
        <div>
          <h3 className="font-body text-base font-semibold break-words">
            <Link
              href={`/rooms/${room.slug}`}
              className="cursor-pointer after:absolute after:inset-0"
            >
              {room.name}
            </Link>
          </h3>
          <div className="mt-1">
            <RoomFacts capacity={room.capacity} area={room.area} size="card" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-heading">{t('viewDetails')}</span>
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-heading transition-colors duration-200 group-hover:bg-primary group-hover:text-on-primary"
          >
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  )
}
