import { CloudOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'

/** Đọc được cấu hình nhưng không đọc được nội dung công bố: giữ vỏ, không bản cũ, không chi tiết lỗi. */
export function HomeUnavailable() {
  const t = useTranslations('home.unavailable')
  const states = useTranslations('states')
  return (
    <StateView
      icon={CloudOff}
      title={t('title')}
      description={t('description')}
      actions={
        // `href` rỗng trỏ lại chính trang đang mở.
        <a href="" className={buttonClass()}>
          {states('retry')}
        </a>
      }
    />
  )
}
