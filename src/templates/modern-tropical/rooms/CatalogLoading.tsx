import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { BannerDock, SearchBarSkeleton } from '../BannerDock'
import { CONTAINER } from '../home/layout'
import { PageBannerSkeleton } from '../PageBannerSkeleton'

export function CatalogLoading({ hasImage }: { hasImage: boolean }) {
  return (
    <LoadingRegion>
      {/* Banner và thẻ cùng cỡ với trang để nội dung thật không đẩy bố cục. */}
      <PageBannerSkeleton hasImage={hasImage} />
      <BannerDock>
        <SearchBarSkeleton />
      </BannerDock>
      <div className={`${CONTAINER} pt-8 pb-10 xl:pt-10`}>
        <Skeleton className="h-7 w-40" />
        <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item}>
              <Skeleton className="aspect-[1.92/1] w-full" />
              <Skeleton className="mt-2 h-28 w-full" />
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  )
}
