import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'
import '../globals.css'

type Props = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite()
  const t = await getTranslations({ locale, namespace: 'states' })
  // Chưa có nội dung công bố đầy đủ: không cho lập chỉ mục. SEO thật thuộc FE-04.
  return {
    title: state.kind === 'ready' ? state.site.hotelName : t('unavailable.title'),
    robots: { index: false, follow: false },
  }
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params
  if (!isAppLocale(locale)) notFound()

  const state = await loadSite()
  const template = resolveTemplate(state.kind === 'ready' ? state.site.templateCode : undefined)
  const { Shell, Unavailable } = template

  return (
    <html lang={locale} className={template.themeClassName} style={template.fontVariables}>
      <body>
        {/* Component client cần ngữ cảnh i18n; thông điệp UI tĩnh không chứa bí mật. */}
        <NextIntlClientProvider>
          {state.kind === 'ready' ? <Shell site={state.site}>{children}</Shell> : <Unavailable />}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
