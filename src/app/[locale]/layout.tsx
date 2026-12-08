import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { BookingHandoffProvider } from '@/features/booking/handoff'
import { NavigationTracker } from '@/features/navigation/react'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { PublishedLocalesProvider } from '@/i18n/published'
import { getServerConfig } from '@/lib/config/server'
import { resolveTemplate } from '@/templates/registry'
import '../globals.css'

type Props = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  const t = await getTranslations({ locale, namespace: 'states' })
  // `%s` trong tên khách sạn không được coi là chỗ chèn tiêu đề.
  const name = state.kind === 'ready' ? state.site.hotelName : undefined
  return {
    // URL tuyệt đối của metadata luôn theo canonical origin đã cấu hình, không theo header `Host`.
    metadataBase: new URL(getServerConfig().canonicalOrigin),
    title: name
      ? { default: name, template: `%s | ${name.replaceAll('%s', '')}` }
      : t('unavailable.title'),
    // Mặc định không lập chỉ mục; trang công khai có đủ dữ liệu tự bật lại.
    robots: { index: false, follow: false },
  }
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params
  if (!isAppLocale(locale)) notFound()

  const state = await loadSite(locale)
  const template = resolveTemplate(state.kind === 'ready' ? state.site.templateCode : undefined)
  const { Shell, Unavailable } = template
  const fonts = template.fonts(locale)

  return (
    <html lang={locale} className={template.themeClassName} style={fonts.variables}>
      <body>
        {/* Khai báo phông CJK chỉ có ở locale cần nó; React đưa thẻ vào `<head>`. */}
        {fonts.stylesheet ? (
          <link rel="stylesheet" href={fonts.stylesheet} precedence="default" />
        ) : null}
        {/* Component client cần ngữ cảnh i18n; thông điệp UI tĩnh không chứa bí mật. */}
        <NextIntlClientProvider>
          <NavigationTracker />
          <PublishedLocalesProvider locales={getServerConfig().publishedLocales}>
            {/* Báo giá đang dùng được giữ trong bộ nhớ trang để bước đặt phòng đọc (FE-07). */}
            <BookingHandoffProvider locale={locale}>
              {state.kind === 'ready' ? (
                <Shell site={state.site}>{children}</Shell>
              ) : (
                <Unavailable />
              )}
            </BookingHandoffProvider>
          </PublishedLocalesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
