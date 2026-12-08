'use client'

// Biểu mẫu thông tin khách (S2). Giá trị chỉ ở bộ nhớ trang; biểu mẫu không có `action` và không gửi đi đâu.

import { useTranslations } from 'next-intl'
import { TextField } from '@/components/ui/TextField'
import { TextareaField } from '@/components/ui/TextareaField'
import { flowStore } from '@/features/booking/flow/store'
import {
  EMAIL_MAX,
  NAME_MAX,
  NOTES_MAX,
  type GuestDraft,
  type GuestErrors,
  type GuestField,
} from '@/features/booking/guest'

export const GUEST_FORM_ID = 'booking-guest'
export const guestFieldId = (field: GuestField) => `booking-${field}`

const MAX: Record<GuestField, number> = {
  fullName: NAME_MAX,
  email: EMAIL_MAX,
  // Rộng hơn quy tắc để khách gõ được dấu ngăn; quy tắc thật kiểm sau khi bỏ dấu ngăn.
  phone: 40,
  notes: NOTES_MAX,
}

export function GuestForm({
  guest,
  errors,
  onSubmit,
}: {
  guest: GuestDraft
  errors: GuestErrors
  onSubmit: () => void
}) {
  const t = useTranslations('booking.checkout.guest')
  const shared = (field: GuestField) => {
    const error = errors[field]
    return {
      id: guestFieldId(field),
      name: field,
      value: guest[field],
      maxLength: MAX[field],
      error: error ? t(`errors.${field}.${error}`, { max: MAX[field] }) : undefined,
      onChange: (event: { target: { value: string } }) =>
        flowStore.dispatch({ type: 'guest/changed', field, value: event.target.value }),
      onBlur: () => flowStore.dispatch({ type: 'guest/blurred', field }),
    }
  }
  return (
    <form
      id={GUEST_FORM_ID}
      // `post` để dữ liệu không bao giờ lên URL, kể cả khi trình duyệt gửi trước lúc trang kịp gắn sự kiện.
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      aria-labelledby={`${GUEST_FORM_ID}-title`}
      className="rounded-panel border border-border-soft bg-surface-card p-4 md:p-6"
    >
      <h2 id={`${GUEST_FORM_ID}-title`} className="font-body text-xl font-semibold">
        {t('title')}
      </h2>
      <p className="mt-1 text-[15px]">{t('description')}</p>
      <div className="mt-4 space-y-4">
        <TextField {...shared('fullName')} label={t('fullName')} required autoComplete="name" />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            {...shared('email')}
            label={t('email')}
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
          />
          <TextField
            {...shared('phone')}
            label={t('phone')}
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
        </div>
        <TextareaField
          {...shared('notes')}
          label={`${t('notes')} (${t('optional')})`}
          rows={5}
          counter={(count, max) => t('counter', { count, max })}
        />
      </div>
    </form>
  )
}
