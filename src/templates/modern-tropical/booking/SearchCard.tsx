import type { ReactNode } from 'react'

/** Thẻ trắng chứa thanh tìm phòng chồng lên mép dưới banner (M01, M02). */
export function SearchCard({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1093px] rounded-panel bg-surface-card p-2.5 text-text shadow-panel xl:px-4">
      {children}
    </div>
  )
}
