import {
  Bath,
  Coffee,
  Fence,
  LampDesk,
  Leaf,
  Refrigerator,
  ShowerHead,
  Snowflake,
  Tv,
  Vault,
  Wifi,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { classNames } from '@/components/ui/class-names'
import type { AmenityKey, RoomFeature } from '@/features/rooms/view-model'

const ICONS: Record<AmenityKey, LucideIcon> = {
  wifi: Wifi,
  airConditioning: Snowflake,
  privateBathroom: ShowerHead,
  breakfast: Coffee,
  balcony: Fence,
  tv: Tv,
  minibar: Refrigerator,
  safe: Vault,
  hairDryer: Wind,
  bathtub: Bath,
  workDesk: LampDesk,
}

/** Thẻ danh mục chỉ có chỗ cho một hàng tiện nghi (M02). */
const COMPACT_LIMIT = 3

/**
 * `compact`: hàng nhỏ trong thẻ phòng (M02), tối đa ba mục. `grid`: lưới hai cột cạnh thông tin phòng và
 * trong tab Tiện nghi (M03); ô hướng nhìn mang chữ của khách sạn.
 */
export function AmenityList({
  features,
  variant,
}: {
  features: RoomFeature[]
  variant: 'compact' | 'grid'
}) {
  const t = useTranslations('amenities')
  const compact = variant === 'compact'
  return (
    <ul
      aria-label={t('label')}
      className={
        compact
          ? 'flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-text'
          : 'grid grid-cols-2 gap-x-2 gap-y-3.5 text-[15px]'
      }
    >
      {features.slice(0, compact ? COMPACT_LIMIT : undefined).map((feature) => {
        const view = feature.kind === 'view'
        const Icon = view ? Leaf : ICONS[feature.key]
        return (
          <li
            key={view ? 'view' : feature.key}
            className={classNames('flex min-w-0 items-center', compact ? 'gap-1.5' : 'gap-2.5')}
          >
            <Icon
              aria-hidden
              className={classNames('shrink-0 text-heading', compact ? 'size-4' : 'size-[22px]')}
              strokeWidth={1.6}
            />
            {view ? (
              <span lang={feature.lang} className="min-w-0 break-words">
                {feature.text}
              </span>
            ) : (
              <span className="min-w-0 break-words">{t(feature.key)}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export const amenityFeatures = (amenities: AmenityKey[]): RoomFeature[] =>
  amenities.map((key) => ({ kind: 'amenity', key }))
