import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import { CONTAINER } from './home/layout'

/**
 * Khối chồng lên mép dưới banner (thanh tìm phòng; M02 và trang chủ, ADR 027): một phần nằm trên ảnh, phần còn
 * lại trên nền nội dung. Banner đi kèm khai `overlap` để chừa phần bị che dưới khối chữ.
 */
export function BannerDock({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`mt-banner-dock ${CONTAINER} relative z-10 -mt-6 xl:-mt-12 ${className}`}>
      {children}
    </div>
  )
}

/** Chỗ của thanh tìm phòng trong khung chờ. */
export function SearchBarSkeleton() {
  return <Skeleton className="mx-auto h-40 w-full max-w-[1093px] rounded-panel md:h-32" />
}
