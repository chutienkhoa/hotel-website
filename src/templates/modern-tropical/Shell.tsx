import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { bookingAction, type SiteView } from '@/features/website-config/view-model'
import { Footer } from './Footer'
import { Header } from './Header'
import { NavigationSpinner } from './NavigationSpinner'

export function Shell({ site, children }: { site: SiteView; children: ReactNode }) {
  const t = useTranslations('shell')
  return (
    <div className="mt-shell relative flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-40 focus:rounded-control focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary"
      >
        {t('skipToContent')}
      </a>
      <Header hotelName={site.hotelName} action={bookingAction(site)} />
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer site={site} />
      <NavigationSpinner />
    </div>
  )
}
