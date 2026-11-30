import {
  Baby,
  BedDouble,
  Bike,
  BusFront,
  Car,
  Coffee,
  ConciergeBell,
  Dumbbell,
  Flower2,
  Heart,
  House,
  Layers,
  Leaf,
  MapPin,
  Martini,
  Motorbike,
  PawPrint,
  Plane,
  Sparkles,
  SquareParking,
  Utensils,
  WashingMachine,
  Waves,
  WavesLadder,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import type { Amenity } from '@/features/home/view-model'

// Khóa icon của PMS (`HotelAmenityIcon`) và hình nét đơn sắc của template. Khóa mới mà website chưa biết dùng
// hình chung, không làm hỏng trang.
const ICONS: Record<string, LucideIcon> = {
  BEACH: Waves,
  MOTORBIKE: Motorbike,
  BICYCLE: Bike,
  CAR: Car,
  WIFI: Wifi,
  BREAKFAST: Coffee,
  RESTAURANT: Utensils,
  BAR: Martini,
  GARDEN: Leaf,
  POOL: WavesLadder,
  SPA: Flower2,
  GYM: Dumbbell,
  PARKING: SquareParking,
  AIRPORT_TRANSFER: Plane,
  SHUTTLE: BusFront,
  LAUNDRY: WashingMachine,
  RECEPTION: ConciergeBell,
  FAMILY: Baby,
  PET: PawPrint,
  LOCATION: MapPin,
  BED: BedDouble,
  HOUSE: House,
  DESIGN: Layers,
  HEART: Heart,
}

export function amenityIcon(key: string): LucideIcon {
  return Object.hasOwn(ICONS, key) ? ICONS[key] : Sparkles
}

/**
 * Lưới tiện ích khách sạn (M01, UI-03): 3 cột (2 cột dưới 768), mỗi mục icon, tên, mô tả ngắn. Số mục tùy ý;
 * không có mục thì không dựng.
 */
export function AmenityGrid({ items, label }: { items: Amenity[]; label: string }) {
  if (items.length === 0) return null
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:gap-x-5 xl:gap-y-10"
    >
      {items.map((item, index) => {
        const Icon = amenityIcon(item.icon)
        return (
          <li key={`${index}-${item.title}`} className="min-w-0 break-words">
            <Icon aria-hidden className="size-10 text-heading" strokeWidth={1.3} />
            <p lang={item.titleLang} className="mt-3 text-[15px] font-semibold text-heading">
              {item.title}
            </p>
            {item.description ? (
              <p lang={item.descriptionLang} className="mt-1 text-sm text-muted">
                {item.description}
              </p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
