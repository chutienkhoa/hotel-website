'use client'

import { Check, Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

const SHOWN_MS = 4000

/**
 * Sao chép một giá trị (mã đặt phòng, số tài khoản, nội dung chuyển khoản). Trình duyệt chặn bộ nhớ tạm thì không
 * báo "đã sao chép"; giá trị vẫn nằm trên trang để khách tự chọn.
 */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useTranslations('booking.checkout.actions')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), SHOWN_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  const Icon = copied ? Check : Copy

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label={t('copy', { label })}
        onClick={() => void copy()}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control text-primary hover:bg-note-bg"
      >
        <Icon aria-hidden className="size-5" />
      </button>
      <span role="status" className="text-sm text-primary">
        {copied ? t('copied') : ''}
      </span>
    </span>
  )
}
