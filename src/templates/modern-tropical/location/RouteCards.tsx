import {
  Bus,
  Car,
  ChevronRight,
  Hotel,
  MapPin,
  Plane,
  Ship,
  TowerControl,
  TrainFront,
  type LucideIcon,
} from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import type { LocationRoute } from '@/features/content/location-view'
import { CONTAINER } from '../home/layout'
import { SectionHeading } from '../home/SectionHeading'
import { PhotoFrame } from './PhotoFrame'

// Hình cạnh tiêu đề và hình của điểm đi trong sơ đồ; khóa lạ dùng ghim.
const ICONS: Record<string, { title: LucideIcon; origin: LucideIcon }> = {
  AIRPORT: { title: Plane, origin: TowerControl },
  FERRY: { title: Ship, origin: Ship },
  BUS: { title: Bus, origin: Bus },
  TRAIN: { title: TrainFront, origin: TrainFront },
}
const GENERAL = { title: MapPin, origin: MapPin }

const NODE = 'flex w-20 shrink-0 flex-col items-center text-center xl:w-24'
const NODE_LABEL = 'mt-1.5 text-[13px] leading-snug font-semibold break-words text-heading'

/** Sơ đồ ba nút của M12: điểm đi, đi ô tô (thời gian, khoảng cách), khách sạn. */
function Diagram({ route, hotelName }: { route: LocationRoute; hotelName: string }) {
  const t = useTranslations('location')
  const format = useFormatter()
  const { origin, duration, distanceKm } = route
  if (!origin || (!duration && distanceKm === undefined)) return null
  const Origin = (ICONS[route.type] ?? GENERAL).origin
  const time = duration
    ? duration.to === undefined
      ? t('routes.duration', { minutes: duration.from })
      : t('routes.durationRange', { from: duration.from, to: duration.to })
    : undefined
  const distance =
    distanceKm === undefined
      ? undefined
      : t('distance', { distance: format.number(distanceKm, { maximumFractionDigits: 1 }) })
  return (
    <div className="mt-4 flex items-start">
      <p className={NODE}>
        <Origin aria-hidden className="size-6 text-primary" strokeWidth={1.6} />
        <span lang={origin.lang} className={`${NODE_LABEL} max-w-full`}>
          {origin.text}
        </span>
      </p>
      <p className="min-w-0 flex-1 text-center">
        <span aria-hidden className="flex h-6 items-center gap-2 text-primary">
          <span className="h-px min-w-2 flex-1 bg-current opacity-60" />
          <Car className="size-6 shrink-0" strokeWidth={1.6} />
          <span className="h-px min-w-2 flex-1 bg-current opacity-60" />
          <ChevronRight className="-ml-[15px] size-3.5 shrink-0 opacity-60" />
        </span>
        <span className="sr-only">{t('routes.byRoad')}: </span>
        {time ? <span className="mt-1.5 block text-[13px] leading-snug">{time}</span> : null}
        {distance ? (
          <span className={`block text-[13px] leading-snug ${time ? '' : 'mt-1.5'}`}>
            {time ? `(${distance})` : distance}
          </span>
        ) : null}
      </p>
      <p className={NODE}>
        <Hotel aria-hidden className="size-6 text-primary" strokeWidth={1.6} />
        <span className={`${NODE_LABEL} max-w-full`}>{hotelName}</span>
      </p>
    </div>
  )
}

/**
 * Cách di chuyển (M12): mỗi cách một thẻ có ảnh bên trái, hình và tiêu đề, mô tả, sơ đồ; hai cột từ 1280, một
 * cột dưới đó, ảnh nằm trên chữ ở mobile. Không cách nào thì ẩn cả mục.
 */
export function RouteCards({ routes, hotelName }: { routes: LocationRoute[]; hotelName: string }) {
  const t = useTranslations('location.routes')
  if (routes.length === 0) return null
  return (
    <section aria-labelledby="location-routes">
      <div className={`${CONTAINER} pb-8`}>
        <SectionHeading
          id="location-routes"
          eyebrow={t('eyebrow')}
          title={t('title', { hotel: hotelName })}
          size="about"
        />
        <ul className="mt-5 grid gap-[18px] xl:grid-cols-2">
          {routes.map((route, index) => {
            const Icon = (ICONS[route.type] ?? GENERAL).title
            return (
              <li
                key={`${index}-${route.title.text}`}
                className="flex min-w-0 flex-col gap-4 rounded-panel border border-border-soft bg-surface p-3 md:flex-row md:gap-5"
              >
                <PhotoFrame
                  image={route.image}
                  icon={Icon}
                  sizes="(min-width: 80rem) 191px, (min-width: 48rem) 192px, 100vw"
                  className="aspect-[16/10] w-full shrink-0 rounded-control md:aspect-auto md:min-h-[197px] md:w-48 xl:w-[min(13.3vw,191px)]"
                />
                <div className="min-w-0 flex-1 pb-1 md:py-1 md:pr-2">
                  <div className="flex items-start gap-3">
                    <Icon aria-hidden className="size-8 shrink-0 text-primary" strokeWidth={1.4} />
                    <h3
                      lang={route.title.lang}
                      className="min-w-0 self-center text-xl leading-[1.3] break-words xl:text-[22px]"
                    >
                      {route.title.text}
                    </h3>
                  </div>
                  {route.description ? (
                    <p
                      lang={route.description.lang}
                      className="mt-2 text-[15px] leading-[1.6] break-words"
                    >
                      {route.description.text}
                    </p>
                  ) : null}
                  <Diagram route={route} hotelName={hotelName} />
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
