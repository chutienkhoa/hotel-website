import { useTranslations } from 'next-intl'
import { ArrowLink } from '@/components/ui/ArrowLink'
import { Notice } from '@/components/ui/Notice'
import type { RoomsState } from '@/features/home/view-model'
import { RoomCard } from '../RoomCard'
import { CONTAINER } from './layout'
import { SectionHeading } from './SectionHeading'

/**
 * Phòng nổi bật (M01). Hợp đồng danh mục không có giá (DV-20). Không có phòng công bố thì ẩn cả mục; lỗi
 * đọc danh sách thì giữ tiêu đề và báo ngắn gọn.
 */
export function RoomsSection({ state }: { state: RoomsState }) {
  const t = useTranslations('home.rooms')
  if (state.kind === 'ready' && state.rooms.length === 0) return null
  return (
    <section aria-labelledby="home-rooms" className={`${CONTAINER} py-8 xl:py-7`}>
      <SectionHeading
        id="home-rooms"
        eyebrow={t('eyebrow')}
        title={t('title')}
        size="rooms"
        action={
          state.kind === 'ready' ? (
            <ArrowLink href="/rooms" prefetch={false}>
              {t('viewAll')}
            </ArrowLink>
          ) : undefined
        }
      />
      {state.kind === 'error' ? (
        <div className="mt-5 max-w-xl">
          <Notice tone="warning" title={t('error')} />
        </div>
      ) : (
        <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {state.rooms.map((room) => (
            <li key={room.slug} className="min-w-0">
              <RoomCard
                name={room.name}
                href={`/rooms/${room.slug}`}
                capacity={room.capacity}
                image={room.image}
                description={room.description}
                prefetch={false}
                footer={<span className="font-semibold text-heading">{t('viewDetails')}</span>}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
