import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { CONTAINER } from '../home/layout'
import { PageBannerSkeleton } from '../PageBannerSkeleton'

export function ContactLoading({ hasImage }: { hasImage: boolean }) {
  return (
    <LoadingRegion>
      {/* Banner cùng cỡ và cùng kiểu header với trang; hai cột gần với nội dung thật. */}
      <PageBannerSkeleton hasImage={hasImage} />
      <div
        className={`${CONTAINER} grid gap-8 pt-14 pb-10 xl:grid-cols-[minmax(0,526fr)_minmax(0,690fr)] xl:gap-x-13`}
      >
        <div>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-3 h-10 w-full max-w-sm" />
          <Skeleton className="mt-6 h-56 w-full" />
          <Skeleton className="mt-8 aspect-[526/241] w-full" />
        </div>
        <Skeleton className="h-120 w-full xl:h-full" />
      </div>
    </LoadingRegion>
  )
}
