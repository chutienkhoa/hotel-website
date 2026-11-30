import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { BannerDock, SearchBarSkeleton } from '../BannerDock'
import { CONTAINER } from './layout'

function RoomBlocks() {
  return (
    <div className={`${CONTAINER} py-8 xl:py-7`}>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-10 w-72 max-w-full" />
      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          // Cùng tỉ lệ ảnh và chiều cao thân thẻ để nội dung thật không đẩy bố cục.
          <div key={item}>
            <Skeleton className="aspect-[1.92/1] w-full" />
            <Skeleton className="mt-2 h-24 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function RoomsLoading() {
  return (
    <LoadingRegion>
      <RoomBlocks />
    </LoadingRegion>
  )
}

export function HomeLoading() {
  return (
    <LoadingRegion>
      {/* Khai cùng kiểu header với `HomeView`: header không đổi kiểu hay xê dịch khi nội dung thay khung chờ. */}
      <div data-header="transparent">
        <Skeleton className="mt-home-banner-skeleton rounded-none" />
      </div>
      <BannerDock className="pb-6 xl:pb-8">
        <SearchBarSkeleton />
      </BannerDock>
      <Skeleton className="h-38 rounded-none" />
      <RoomBlocks />
    </LoadingRegion>
  )
}
