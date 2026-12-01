'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, type ReactNode } from 'react'

/** Tấm trượt từ đáy ở màn hẹp (S6, M2): hộp thoại cao tối đa 90% màn hình; đóng thì báo giá vẫn còn. */
export function QuoteSheet({
  label,
  onClose,
  children,
}: {
  label: string
  onClose: () => void
  children: ReactNode
}) {
  const t = useTranslations('ui')
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // Bấm vùng mờ phía ngoài tấm.
        if (event.target === event.currentTarget) onClose()
      }}
      className="mt-auto mb-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-surface-card text-text shadow-panel backdrop:bg-footer/45"
    >
      <div className="relative p-5">
        <button
          type="button"
          aria-label={t('close')}
          onClick={onClose}
          className="absolute top-2.5 right-2.5 flex size-11 cursor-pointer items-center justify-center rounded-control"
        >
          <X aria-hidden className="size-5" />
        </button>
        {children}
      </div>
    </dialog>
  )
}
