import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { CONTAINER } from '../home/layout'
import { PageBannerSkeleton } from '../PageBannerSkeleton'

export function LocationLoading({ hasImage }: { hasImage: boolean }) {
  return (
    <LoadingRegion>
      {/* Banner cùng cỡ và cùng kiểu header với trang; bản đồ, thẻ liên hệ và hai thẻ gần với nội dung thật. */}
      <PageBannerSkeleton hasImage={hasImage} />
      <div className={`${CONTAINER} pt-14 pb-8`}>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-3 h-10 w-full max-w-md" />
        <div className="mt-6 grid gap-5 xl:mt-9 xl:grid-cols-[minmax(0,840fr)_minmax(0,425fr)]">
          <Skeleton className="h-70 w-full md:h-90 xl:h-[min(29.45vw,424px)]" />
          <Skeleton className="h-64 w-full xl:h-full" />
        </div>
      </div>
      <div className={`${CONTAINER} grid gap-[18px] pb-8 xl:grid-cols-2`}>
        {[0, 1].map((item) => (
          <Skeleton key={item} className="h-56 w-full" />
        ))}
      </div>
    </LoadingRegion>
  )
}
