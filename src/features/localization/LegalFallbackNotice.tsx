import { useTranslations } from 'next-intl'
import { Notice } from '@/components/ui/Notice'
import type { AppLocale } from '@/i18n/locales'

/**
 * Báo khách rằng văn bản pháp lý (quyền riêng tư, điều khoản, chính sách hủy) đang là bản gốc vì chưa có bản
 * dịch (UI-02). Đặt ngay trước văn bản và gắn `lang` của `fallbackLang` cho văn bản đó. Không có bản dịch giả
 * và không để bản gốc trông như bản chính thức của ngôn ngữ trang. Các trang chính sách của FE-05 dùng khối này.
 */
export function LegalFallbackNotice({ lang }: { lang: AppLocale | undefined }) {
  const t = useTranslations('content')
  if (!lang) return null
  return <Notice tone="info" title={t('legalFallback')} />
}
