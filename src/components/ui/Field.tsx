import { CircleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

export type FieldTextProps = {
  label: string
  hint?: string
  error?: string
  required?: boolean
}

export const CONTROL_CLASS =
  'w-full rounded-control border border-control-border bg-surface-card text-base text-text ' +
  'placeholder:text-muted disabled:cursor-not-allowed disabled:bg-neutral-bg disabled:text-muted ' +
  'aria-[invalid=true]:border-2 aria-[invalid=true]:border-danger'

export function fieldIds(id: string, hint?: string, error?: string) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return { hintId, errorId, describedBy }
}

/** Nhãn luôn hiện, gợi ý, và lỗi nằm cạnh trường; dùng chung cho ô nhập, textarea và select. */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FieldTextProps & { id: string; children: ReactNode }) {
  const t = useTranslations('ui')
  const { hintId, errorId } = fieldIds(id, hint, error)
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold text-heading">
        {label}
        {required ? (
          <>
            <span aria-hidden className="text-danger">
              {' *'}
            </span>
            <span className="sr-only">{` (${t('required')})`}</span>
          </>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="mb-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-sm text-danger-strong">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  )
}
