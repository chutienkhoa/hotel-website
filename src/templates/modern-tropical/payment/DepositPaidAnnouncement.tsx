'use client'

// Báo cho trình đọc màn hình khi PMS chuyển cọc đang chờ sang đã đủ ngay trên trang đang mở (PMS-SEPAY M6). Vùng
// `aria-live` ẩn luôn có sẵn từ lần render đầu để trình đọc nhận thay đổi; chỉ có chữ sau lần chuyển đó, nên không
// đọc ở mỗi lần tự kiểm tra, không đọc khi mở trang đã đủ cọc, không dời focus và không đổi giao diện thẻ cọc.

import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function DepositPaidAnnouncement({
  awaiting,
  paid,
}: {
  /** Cọc đang chờ khách chuyển khoản theo PMS. */
  awaiting: boolean
  /** PMS đã ghi nhận đủ cọc. */
  paid: boolean
}) {
  const t = useTranslations('manageBooking.deposit')
  const [sawAwaiting, setSawAwaiting] = useState(awaiting)
  const [changed, setChanged] = useState(false)
  // Điều chỉnh state trong lúc render (không qua effect): chỉ chuyển từ đang chờ sang đủ mới bật thông báo.
  if (awaiting && !sawAwaiting) setSawAwaiting(true)
  if (paid && sawAwaiting && !changed) setChanged(true)

  return (
    <p aria-live="polite" aria-atomic="true" className="sr-only" data-testid="deposit-paid-live">
      {changed && paid ? `${t('paid.title')}. ${t('paid.text')}` : null}
    </p>
  )
}
