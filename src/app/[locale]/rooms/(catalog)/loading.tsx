import { heroImage } from '@/features/website-config/hero-images'
import { resolveTemplate } from '@/templates/registry'

// Đặt trong nhóm (catalog), không ở rooms/: khung chờ phía trên `[slug]` làm phòng không tồn tại trả 200.
export default function RoomsLoading() {
  const { rooms } = resolveTemplate()
  return <rooms.CatalogLoading hasImage={heroImage('rooms') !== undefined} />
}
