import { CloudOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'

/** Tạm gián đoạn: không có dữ liệu khách sạn nào, không có bản lưu nào dùng được (STG-WEB-BUG-03). Tải lại là liên kết thường. */
export function Unavailable() {
  const t = useTranslations('states')
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <StateView
        icon={CloudOff}
        title={t('unavailable.title')}
        description={t('unavailable.description')}
        actions={
          // `href` rỗng trỏ lại chính trang đang mở.
          <a href="" className={buttonClass()}>
            {t('retry')}
          </a>
        }
      />
    </main>
  )
}
