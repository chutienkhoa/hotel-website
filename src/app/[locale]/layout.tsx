import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { isAppLocale } from '@/i18n/messages'
import '../globals.css'

type Props = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const t = await getTranslations({ locale, namespace: 'foundation' })
  // Trang nền tảng không phải website công bố: không cho lập chỉ mục. SEO thật thuộc FE-04.
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params
  if (!isAppLocale(locale)) notFound()

  return (
    <html lang={locale}>
      <body>
        {/* `Link` của next-intl là Client Component nên cần ngữ cảnh i18n; thông điệp UI tĩnh không chứa bí mật. */}
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
