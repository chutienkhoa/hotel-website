import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

// Trang giữ chỗ của FE-01: chỉ để kiểm chứng nền tảng (Tailwind, i18n, build). Không có nội dung sản phẩm.
export default function FoundationPage() {
  const t = useTranslations('foundation')

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 data-testid="foundation-title" className="text-2xl font-semibold">
        {t('title')}
      </h1>
      <p className="mt-4">{t('description')}</p>
      <nav aria-label={t('languageLabel')} className="mt-6 flex gap-4">
        <Link href="/" locale="vi" lang="vi" hrefLang="vi">
          {t('languageVi')}
        </Link>
        <Link href="/" locale="en" lang="en" hrefLang="en">
          {t('languageEn')}
        </Link>
      </nav>
    </main>
  )
}
