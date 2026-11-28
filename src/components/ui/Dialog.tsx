'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, type ReactNode } from 'react'

/**
 * Hộp thoại modal bằng `<dialog>` gốc: trình duyệt giữ focus bên trong, đóng bằng Escape và trả focus
 * về phần tử đã mở. `busy` chặn đóng trong lúc đang xử lý.
 */
export function Dialog({
  open,
  title,
  busy = false,
  onClose,
  children,
  actions,
}: {
  open: boolean
  title: string
  busy?: boolean
  onClose: () => void
  children?: ReactNode
  actions?: ReactNode
}) {
  const t = useTranslations('ui')
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-card bg-surface p-6 text-text shadow-panel backdrop:bg-footer/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-2xl">
          {title}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label={t('close')}
          className="-m-2 inline-flex size-11 items-center justify-center rounded-control"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
      {actions ? (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">{actions}</div>
      ) : null}
    </dialog>
  )
}
