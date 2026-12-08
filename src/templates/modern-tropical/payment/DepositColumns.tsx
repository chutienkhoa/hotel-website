// Bố cục ba cột của thẻ cọc, dùng chung cho Kết quả đặt phòng và Quản lý đặt phòng (PMS-WEB-03 M5B, PO chọn phương án 2,
// 2026-12-03): chi tiết cọc | chuyển khoản | VietQR; chân thẻ rộng hết bề ngang mang các lưu ý. Chỉ là bố cục: không
// tính gì, không quyết định hiện hay ẩn gì. Cột nào vắng thì không chừa chỗ.
//
// Theo bề rộng của THẺ (container query), không theo màn hình: thẻ ở cột chính của Quản lý đặt phòng hẹp hơn thẻ của trang
// kết quả ở cùng một màn hình.
//   - hẹp: một cột (chi tiết, chuyển khoản, VietQR, rồi lưu ý);
//   - vừa: chi tiết và chuyển khoản ở hàng đầu, VietQR ở giữa hàng sau;
//   - rộng: ba cột (nếu không có VietQR thì hai cột).

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { classNames } from '@/components/ui/class-names'

/** Tiêu đề cột: cùng kiểu và cùng mép trên ở cả ba cột. */
export function ColumnHeading({
  icon: Icon,
  id,
  children,
}: {
  icon: LucideIcon
  id?: string
  children: ReactNode
}) {
  return (
    <h3 id={id} className="flex items-center gap-2 font-body text-base font-semibold">
      <Icon aria-hidden className="size-5 shrink-0 text-primary" strokeWidth={1.6} />
      {children}
    </h3>
  )
}

const SEPARATOR = 'border-t border-border-soft pt-4'

export function DepositColumns({
  details,
  transfer,
  qr,
}: {
  details: ReactNode
  transfer: ReactNode
  /** Vắng thì không có cột thứ ba và hàng thứ hai. */
  qr?: ReactNode
}) {
  const withQr = qr !== undefined && qr !== null
  return (
    <div className="@container">
      <div
        className={classNames(
          'grid gap-4 @xl:grid-cols-2 @xl:gap-x-6',
          withQr &&
            '@4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,18.5rem)] @4xl:gap-x-8',
        )}
      >
        <div className="min-w-0">{details}</div>
        <div
          className={classNames(
            'min-w-0',
            SEPARATOR,
            '@xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-6',
            withQr && '@4xl:pl-8',
          )}
        >
          {transfer}
        </div>
        {withQr ? (
          <div
            className={classNames(
              'min-w-0',
              SEPARATOR,
              '@xl:col-span-2',
              '@4xl:col-span-1 @4xl:border-t-0 @4xl:border-l @4xl:pt-0 @4xl:pl-8',
            )}
          >
            {qr}
          </div>
        ) : null}
      </div>
    </div>
  )
}
