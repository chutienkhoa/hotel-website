// Phần chung của ba route chính sách (ADR 031). Thư mục `_` không thành route.
// Không `<Suspense>`: trang chờ đủ dữ liệu ở cả hai cách tải.
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { loadPolicy } from '@/features/content/load-content'
import { POLICY_PATHS, type PolicyKind } from '@/features/content/policy'
import { pageMetadata } from '@/features/seo/eligibility'
import { metaDescription } from '@/features/seo/metadata'
import { loadSite } from '@/features/website-config/load-site'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

export type PolicyProps = { params: Promise<{ locale: string }> }

/** Chỉ trang có văn bản đã công bố mới được lập chỉ mục; còn lại giữ `noindex` của layout. */
export async function policyMetadata(kind: PolicyKind, { params }: PolicyProps): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const t = await getTranslations({ locale, namespace: 'policies' })
  const title = t(`${kind}.title`)
  const policy = await loadPolicy(kind, state.site, locale)
  if (policy.kind !== 'ready' || !policy.text) return { title }
  const { hotelName } = state.site
  return {
    title,
    ...(await pageMetadata({
      locale,
      path: POLICY_PATHS[kind],
      title,
      siteName: hotelName,
      description: metaDescription(t(`${kind}.description`, { hotel: hotelName })),
    })),
  }
}

export async function renderPolicyPage(kind: PolicyKind, { params }: PolicyProps) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải.
  if (state.kind !== 'ready') {
    const { policy: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { policy: template } = resolveTemplate(state.site.templateCode)
  const policy = await loadPolicy(kind, state.site, locale)
  if (policy.kind !== 'ready') return <template.Unavailable />
  return <template.View kind={kind} text={policy.text} contact={state.site.contact} />
}
