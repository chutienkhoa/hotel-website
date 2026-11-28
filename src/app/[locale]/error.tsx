'use client'

import { ServerCrash } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'

/** Lỗi ngoài dự kiến của một trang. Không hiển thị thông điệp hay mã lỗi nội bộ. */
export default function ErrorBoundary({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('states')
  return (
    <StateView
      icon={ServerCrash}
      title={t('error.title')}
      description={t('error.description')}
      actions={<Button onClick={() => retry()}>{t('retry')}</Button>}
    />
  )
}
