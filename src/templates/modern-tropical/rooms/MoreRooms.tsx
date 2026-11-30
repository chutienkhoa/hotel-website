import { useTranslations } from 'next-intl'
import { ArrowLink } from '@/components/ui/ArrowLink'
import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import type { MoreRoom } from '@/features/rooms/view-model'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'
import { RoomCompactCard } from './RoomCompactCard'

const SECTION = 'border-t border-border-soft'
const GRID = 'mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3'

/** "Explore More Rooms" (M03). Không còn phòng khác hoặc đọc danh sách lỗi thì ẩn cả mục. */
export function MoreRooms({ rooms }: { rooms: MoreRoom[] }) {
  const t = useTranslations('rooms.more')
  if (rooms.length === 0) return null
  return (
    <section aria-labelledby="more-rooms" className={SECTION}>
      <div className={`${CONTAINER} py-6`}>
        <SectionHeading
          id="more-rooms"
          eyebrow={t('eyebrow')}
          title={t('title')}
          size="gallery"
          action={<ArrowLink href="/rooms">{t('viewAll')}</ArrowLink>}
        />
        <ul className={GRID}>
          {rooms.map((room) => (
            <li key={room.slug} className="min-w-0">
              <RoomCompactCard room={room} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function MoreRoomsLoading() {
  return (
    <LoadingRegion>
      <div className={SECTION}>
        <div className={`${CONTAINER} py-6`}>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-9 w-64 max-w-full" />
          <div className={GRID}>
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-28 w-full" />
            ))}
          </div>
        </div>
      </div>
    </LoadingRegion>
  )
}
