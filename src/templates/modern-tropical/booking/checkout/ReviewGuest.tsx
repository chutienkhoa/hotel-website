// Cột trái của bước Xem lại (S3): thông tin người đặt và yêu cầu đặc biệt đúng như khách đã nhập, lối chỉnh sửa và
// lưu ý theo chế độ đặt. Chỉ đọc bộ nhớ trang; không đưa gì lên URL.

import { Info, MessageSquareText, Pencil, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import type { GuestDraft } from '@/features/booking/guest'
import type { BookingMode } from '@/features/booking/view-model'
import { Link } from '@/i18n/navigation'

function SectionHeading({
  icon: Icon,
  title,
  editHref,
}: {
  icon: typeof User
  title: string
  editHref?: string
}) {
  const t = useTranslations('booking.checkout.actions')
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex min-w-0 items-center gap-3 font-body text-xl font-semibold">
        <Icon aria-hidden className="size-6 shrink-0" strokeWidth={1.6} />
        {title}
      </h2>
      {editHref ? (
        <Link
          href={editHref}
          aria-label={`${t('edit')}: ${title}`}
          className={buttonClass({ variant: 'secondary' })}
        >
          <Pencil aria-hidden className="size-4" />
          {t('edit')}
        </Link>
      ) : null}
    </div>
  )
}

export function ReviewGuest({
  guest,
  mode,
  editHref,
  notice,
}: {
  guest: GuestDraft
  mode: BookingMode
  /** Vắng khi không còn báo giá để đặt tiếp (S9, G5-Q11). */
  editHref?: string
  /** Hiện khối lưu ý; ẩn khi báo giá đã hết hạn (S7). */
  notice: boolean
}) {
  const t = useTranslations('booking.checkout')
  const notes = guest.notes.trim()
  const rows = [
    [t('guest.fullName'), guest.fullName.trim()],
    [t('guest.email'), guest.email.trim()],
    [t('guest.phone'), guest.phone.trim()],
  ] as const
  const points =
    mode === 'INSTANT'
      ? (['instantNotice', 'notHeld', 'checkDetails'] as const)
      : (['requestNotice', 'checkDetails'] as const)
  return (
    <div className="space-y-5 rounded-panel border border-border-soft bg-surface-card p-4 md:p-6">
      <section>
        <SectionHeading icon={User} title={t('guest.title')} editHref={editHref} />
        <dl className="mt-3">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid gap-x-4 border-b border-border-soft py-2 last:border-b-0 sm:grid-cols-[11rem_minmax(0,1fr)]"
            >
              <dt className="text-[15px] text-muted">{label}</dt>
              <dd className="font-semibold break-words [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {notes ? (
        <section className="border-t border-border-soft pt-5">
          <SectionHeading icon={MessageSquareText} title={t('guest.notes')} editHref={editHref} />
          <p className="mt-3 break-words whitespace-pre-line [overflow-wrap:anywhere]">{notes}</p>
        </section>
      ) : null}
      {notice ? (
        <section className="flex gap-3 rounded-control border border-border-soft bg-note-bg p-4">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <h2 className="font-body text-base font-semibold text-primary">
              {t('review.importantTitle')}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
              {points.map((point) => (
                <li key={point}>{t(`review.${point}`)}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  )
}
