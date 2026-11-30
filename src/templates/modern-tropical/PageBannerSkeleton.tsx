import { Skeleton } from '@/components/ui/Skeleton'

/**
 * Khung chờ của banner trang con: cùng kiểu header và chiều cao với `HeroBanner`, nên header không đổi kiểu và
 * nội dung bên dưới không xê dịch khi trang tới. Có ảnh thì header trong suốt nằm trên banner (ADR 027).
 */
export function PageBannerSkeleton({ hasImage }: { hasImage: boolean }) {
  return (
    <div data-header={hasImage ? 'transparent' : 'solid'}>
      <Skeleton className="mt-page-banner-skeleton rounded-none" />
    </div>
  )
}
