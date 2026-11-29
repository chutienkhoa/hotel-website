import { Leaf } from 'lucide-react'
import type { Amenity } from '@/features/home/view-model'

/**
 * Lưới tiện nghi (M01), số mục tùy ý. Chưa có nguồn dữ liệu cấp khách sạn nên trang chủ hiện không truyền
 * mục nào và lưới không được dựng (backlog PMS Hotel Amenities).
 */
export function AmenityGrid({ items, label }: { items: Amenity[]; label: string }) {
  if (items.length === 0) return null
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3">
      {items.map((item, index) => (
        <li key={`${index}-${item.title}`} className="min-w-0 break-words">
          <Leaf aria-hidden className="size-8 text-heading" strokeWidth={1.4} />
          <p className="mt-3 text-[15px] font-semibold text-heading">{item.title}</p>
          {item.description ? <p className="mt-1 text-sm text-muted">{item.description}</p> : null}
        </li>
      ))}
    </ul>
  )
}
