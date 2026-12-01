'use client'

import { Scan, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { classNames } from '@/components/ui/class-names'
import type { OfferedRoom, RoomExtra } from '@/features/booking/view-model'
import { Link } from '@/i18n/navigation'
import { NightlyRates } from './NightlyRates'
import { Stepper } from './Stepper'

/** Một loại phòng trong kết quả (M02, G1). Trường chưa có dữ liệu thì ẩn, không thay chữ khác. */
export function ResultRow({
  room,
  extra,
  quantity,
  onQuantity,
}: {
  room: OfferedRoom
  extra?: RoomExtra
  quantity: number
  onQuantity: (quantity: number) => void
}) {
  const t = useTranslations('booking.results')
  const rooms = useTranslations('rooms')
  const amenity = useTranslations('amenities')
  const selected = quantity > 0
  const sold = room.soldOut
  return (
    <article
      data-slug={room.slug}
      data-selected={selected || undefined}
      className={classNames(
        'grid gap-2.5 rounded-card shadow-panel md:grid-cols-[220px_minmax(0,1fr)] md:gap-5 xl:grid-cols-[240px_minmax(0,1fr)_208px] min-[90rem]:grid-cols-[325px_minmax(0,1fr)_232px]',
        sold ? 'bg-surface' : 'bg-surface-card',
        // Viền dày 2px khi đã chọn, bù đệm để hàng không nhảy.
        selected ? 'border-2 border-primary p-[11px]' : 'border border-border-soft p-3',
      )}
    >
      <ImageFrame
        src={room.image?.src}
        alt={room.image?.alt ?? ''}
        sizes="(min-width: 90rem) 325px, (min-width: 48rem) 240px, 100vw"
        className={classNames(
          'aspect-[1.92] self-start rounded-image md:aspect-auto md:h-[147px] xl:h-[168px]',
          sold && 'opacity-55 grayscale',
        )}
      />
      <div className="min-w-0">
        <h3 lang={extra?.nameLang} className="text-[22px] break-words">
          {room.name}
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="flex items-center gap-1.5">
            <User aria-hidden className="size-4" strokeWidth={1.6} />
            {t('capacity', { count: room.capacity })}
          </span>
          {room.area ? (
            <>
              <span aria-hidden className="h-3.5 w-px bg-border-soft" />
              <span className="flex items-center gap-1.5">
                <Scan aria-hidden className="size-4" strokeWidth={1.6} />
                {rooms('area', { area: room.area })}
              </span>
            </>
          ) : null}
        </p>
        {extra?.description ? (
          <p lang={extra.descriptionLang} className="mt-1 line-clamp-2 text-sm break-words">
            {extra.description}
          </p>
        ) : null}
        {extra && extra.amenities.length > 0 ? (
          <p className="mt-1 text-sm text-muted">
            {extra.amenities.map((key) => amenity(key)).join(' · ')}
          </p>
        ) : null}
        <Link
          href={`/rooms/${room.slug}`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t('details')}
          <span className="sr-only">: {room.name}</span>
        </Link>
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1 border-t border-border-soft pt-2.5 md:col-span-2 md:flex-row md:flex-wrap md:items-center md:justify-between xl:col-span-1 xl:flex-col xl:flex-nowrap xl:items-end xl:justify-center xl:border-t-0 xl:border-l xl:pt-0 xl:pl-5 xl:text-right">
        {sold ? (
          <p className="rounded-full bg-neutral-bg px-3 py-0.5 text-[13px] font-semibold text-neutral-fg">
            {t('soldOut')}
          </p>
        ) : (
          <>
            {/* Tablet: nhãn, giá, nút giá đêm và số lượng trên một hàng (T1); bảng giá đêm xuống hàng riêng. */}
            <p className="min-w-0 md:contents xl:block">
              <span className="block text-[13px] text-muted">{t('stayPrice')}</span>
              <span className="block text-[22px] font-bold break-words text-heading">
                {room.price}
              </span>
            </p>
            <NightlyRates
              nights={room.nights}
              name={room.name}
              className="md:contents xl:block xl:[&>div:first-child]:justify-end"
              tableClassName="md:order-last md:basis-full xl:order-none xl:basis-auto"
            />
            <div className="flex w-full flex-wrap items-center justify-between gap-2.5 md:w-auto md:justify-end xl:mt-1">
              <p className="rounded-full bg-success-bg px-3 py-0.5 text-[13px] font-semibold text-success-fg">
                {t('available')}
              </p>
              {room.maxSelectable > 0 ? (
                <Stepper
                  label={t('quantity', { room: room.name })}
                  value={quantity}
                  min={0}
                  max={room.maxSelectable}
                  onChange={onQuantity}
                />
              ) : null}
            </div>
          </>
        )}
      </div>
    </article>
  )
}
