import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton'
import { CONTAINER } from '../home/layout'
import { PageBannerSkeleton } from '../PageBannerSkeleton'

export function GalleryLoading({ hasImage }: { hasImage: boolean }) {
  return (
    <LoadingRegion>
      {/* Banner cùng cỡ với trang; khối tiêu đề và hàng ảnh gần với nội dung thật. */}
      <PageBannerSkeleton hasImage={hasImage} />
      <div className={`${CONTAINER} pt-8 pb-10 xl:pt-9`}>
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto mt-4 h-10 w-full max-w-xl" />
        <Skeleton className="mx-auto mt-7 h-11 w-full max-w-2xl rounded-full" />
        <div className="mt-7 grid gap-3 md:grid-cols-2 xl:mt-12 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="aspect-[1.6/1] w-full rounded-panel" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  )
}
