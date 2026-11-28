import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'

// Đặt trong nhóm (home), không ở [locale]: skeleton cấp locale sẽ làm trang không tồn tại trả 200.
export default function HomeLoading() {
  return (
    <LoadingRegion>
      <Skeleton className="h-86 rounded-none md:h-107.5 xl:h-143" />
    </LoadingRegion>
  )
}
