import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { CONTAINER } from '../home/layout'
import { PageBannerSkeleton } from '../PageBannerSkeleton'

export function AboutLoading({ hasImage }: { hasImage: boolean }) {
  return (
    <LoadingRegion>
      {/* Banner cùng cỡ và cùng kiểu header với trang; dải câu chuyện và ba cột gần với nội dung thật. */}
      <PageBannerSkeleton hasImage={hasImage} />
      <div
        className={`${CONTAINER} grid gap-6 py-8 xl:grid-cols-[minmax(0,508fr)_minmax(0,742fr)] xl:items-start xl:gap-[46px] xl:pt-11 xl:pb-[37px]`}
      >
        <Skeleton className="aspect-[1.853/1] w-full rounded-control xl:order-last" />
        <div>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-3 h-10 w-full max-w-md" />
          <Skeleton className="mt-5 h-28 w-full max-w-lg" />
        </div>
      </div>
      <div className={`${CONTAINER} grid gap-5 py-6 md:grid-cols-3`}>
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-32 w-full" />
        ))}
      </div>
    </LoadingRegion>
  )
}
