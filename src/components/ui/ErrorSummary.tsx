'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'

export type FieldError = { fieldId: string; message: string }

/**
 * Tóm tắt lỗi ở đầu form; nhận focus sau lần gửi lỗi và dẫn tới từng trường. `errors` phải là mảng lưu
 * trong state, đặt lại ở mỗi lần gửi: mỗi mảng mới chuyển focus về tóm tắt.
 */
export function ErrorSummary({ errors }: { errors: readonly FieldError[] }) {
  const t = useTranslations('ui')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (errors.length > 0) ref.current?.focus()
  }, [errors])
  if (errors.length === 0) return null
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="rounded-panel bg-error-bg p-4 text-error-fg"
    >
      <p className="font-semibold">{t('errorSummaryTitle')}</p>
      <ul className="mt-2 list-disc pl-5">
        {errors.map((error) => (
          <li key={error.fieldId}>
            <a className="underline" href={`#${error.fieldId}`}>
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
