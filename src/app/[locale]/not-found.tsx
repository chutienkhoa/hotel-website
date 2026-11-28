import { SearchX } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { buttonClass } from '@/components/ui/Button'
import { StateView } from '@/components/ui/StateView'
import { Link } from '@/i18n/navigation'

export default function NotFound() {
  const t = useTranslations('states')
  return (
    <StateView
      icon={SearchX}
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <>
          <Link href="/" className={buttonClass()}>
            {t('backHome')}
          </Link>
          <Link href="/rooms" className={buttonClass({ variant: 'secondary' })}>
            {t('viewRooms')}
          </Link>
        </>
      }
    />
  )
}
