import { useTranslations } from 'next-intl'
import type { SiteView } from '@/features/website-config/view-model'
import { Link } from '@/i18n/navigation'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Lockup } from './Lockup'
import { NAV_ITEMS, POLICY_ITEMS } from './navigation'

const CONTAINER = 'mx-auto max-w-[1440px] px-4 md:px-8 min-[90rem]:px-18'
// Chữ lấy từ PMS không giới hạn độ dài: ngắt chuỗi không có khoảng trắng thay vì đẩy trang tràn ngang.
const DYNAMIC_TEXT = 'max-w-full min-w-0 py-2 break-words'

/** Chân trang một hàng theo M03: không biểu tượng mạng xã hội (DV-02), khẩu hiệu từ PMS (DV-03). */
export function Footer({ site }: { site: SiteView }) {
  const t = useTranslations('shell')
  return (
    <footer className="on-dark bg-footer text-on-footer">
      <div
        className={`${CONTAINER} flex flex-col items-center gap-4 py-3 md:flex-row md:flex-wrap md:justify-between xl:flex-nowrap`}
      >
        <Lockup hotelName={site.hotelName} tone="light" />
        {/* 768–1279: ngôn ngữ nằm cùng hàng với lockup. Chỉ một trong hai vị trí hiển thị. */}
        <div className="-mr-3 hidden md:block xl:hidden">
          <LanguageSwitcher variant="inline" />
        </div>
        <nav
          aria-label={t('footer.navLabel')}
          className="md:order-last md:w-full xl:order-none xl:w-auto"
        >
          <ul className="flex flex-wrap justify-center gap-x-6 text-[15px] font-medium min-[90rem]:gap-x-10">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center hover:underline hover:underline-offset-8"
                >
                  {t(`nav.${item.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-5 md:hidden xl:-mr-3 xl:flex">
          <span aria-hidden className="hidden h-6 w-px bg-on-footer/30 xl:block" />
          <LanguageSwitcher variant="inline" />
        </div>
      </div>
      <div className={CONTAINER}>
        <div className="flex flex-col items-center gap-x-5 border-t border-on-footer/15 py-1 text-center text-[13px] text-on-footer-muted xl:min-h-12 xl:flex-row xl:justify-between xl:py-0 xl:text-left">
          <p className={DYNAMIC_TEXT}>
            {t('footer.copyright', {
              year: String(new Date().getFullYear()),
              hotelName: site.hotelName,
            })}
          </p>
          <ul
            aria-label={t('footer.policiesLabel')}
            className="flex flex-wrap justify-center gap-x-5"
          >
            {POLICY_ITEMS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center hover:underline"
                >
                  {t(`footer.${item.key}`)}
                </Link>
              </li>
            ))}
          </ul>
          {site.tagline ? (
            <p lang={site.taglineLang} className={`${DYNAMIC_TEXT} italic`}>
              {site.tagline}
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  )
}
