'use client'

import { useTranslations } from 'next-intl'
import { useNavigationPending } from '@/features/navigation/react'

/** Spinner giữa màn hình trong lúc chờ trang mới (`theme.css`); trang đang mở giữ nguyên bên dưới. */
export function NavigationSpinner() {
  const t = useTranslations('states')
  if (!useNavigationPending()) return null
  return <div role="progressbar" aria-label={t('loading')} className="mt-spinner" />
}
