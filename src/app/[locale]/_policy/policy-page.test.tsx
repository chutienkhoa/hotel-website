import { isValidElement, type ComponentProps } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PolicyView } from '@/templates/modern-tropical/policy/PolicyView'
import { HomeUnavailable } from '@/templates/modern-tropical/home/HomeUnavailable'
import { MESSAGES } from '@/test/render'
import CancellationPage, * as cancellation from '../cancellation-policy/page'
import PrivacyPage, * as privacy from '../privacy/page'
import TermsPage, * as terms from '../terms/page'

const mocks = vi.hoisted(() => ({ loadSite: vi.fn(), loadPolicy: vi.fn() }))
vi.mock('@/features/website-config/load-site', () => ({ loadSite: mocks.loadSite }))
vi.mock('@/features/content/load-content', () => ({ loadPolicy: mocks.loadPolicy }))
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: 'vi' | 'en'; namespace: string }) => {
    const { createTranslator } = await import('next-intl')
    return createTranslator({ locale, messages: MESSAGES[locale], namespace: namespace as never })
  },
}))
// Metadata đọc cấu hình để biết locale nào được lập chỉ mục; hợp đồng cũ không gọi PMS.
vi.mock('@/lib/config/server', () => ({
  getServerConfig: () => ({ pmsLocalizationVersion: 1, publishedLocales: ['vi', 'en'] }),
}))
vi.mock('next/font/local', () => ({ default: () => ({ style: { fontFamily: 'stub' } }) }))
vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const site = {
  hotelName: 'Khách sạn A',
  templateCode: 'modern-tropical',
  bookingEnabled: false,
  contact: { phone: '+84900000000' },
}
const params = (locale = 'vi') => ({ params: Promise.resolve({ locale }) })

const PAGES = [
  ['privacy', PrivacyPage, privacy.generateMetadata, '/privacy'],
  ['terms', TermsPage, terms.generateMetadata, '/terms'],
  ['cancellation', CancellationPage, cancellation.generateMetadata, '/cancellation-policy'],
] as const

beforeEach(() => {
  vi.resetAllMocks()
  mocks.loadSite.mockResolvedValue({ kind: 'ready', site })
  mocks.loadPolicy.mockResolvedValue({ kind: 'ready', text: { text: 'Nội dung' } })
})

describe.each(PAGES)('route chính sách: %s', (kind, Page, generateMetadata, path) => {
  it('truyền đúng loại, văn bản và liên hệ cho template', async () => {
    const page = await Page(params('en'))
    if (!isValidElement<ComponentProps<typeof PolicyView>>(page)) throw new Error('thiếu nội dung')
    expect(page.type).toBe(PolicyView)
    expect(page.props).toEqual({ kind, text: { text: 'Nội dung' }, contact: site.contact })
    expect(mocks.loadPolicy).toHaveBeenCalledWith(kind, site, 'en')
  })

  it.each(['vi', 'en'] as const)('metadata %s: canonical, hreflang, index', async (locale) => {
    const metadata = await generateMetadata(params(locale))
    const own = locale === 'vi' ? path : `/en${path}`
    expect(metadata).toMatchObject({
      title: MESSAGES[locale].policies[kind].title,
      description: MESSAGES[locale].policies[kind].description.replace('{hotel}', site.hotelName),
      alternates: {
        canonical: own,
        languages: { vi: path, en: `/en${path}`, 'x-default': path },
      },
      openGraph: { url: own, siteName: site.hotelName },
      robots: { index: true, follow: true },
    })
  })

  it.each([{ kind: 'ready' }, { kind: 'unavailable' }])(
    'không có văn bản (%o): chỉ có tiêu đề, giữ noindex của layout',
    async (state) => {
      mocks.loadPolicy.mockResolvedValue(state)
      expect(await generateMetadata(params())).toEqual({
        title: MESSAGES.vi.policies[kind].title,
      })
    },
  )

  it('đọc nội dung lỗi: khối gián đoạn trong vỏ', async () => {
    mocks.loadPolicy.mockResolvedValue({ kind: 'unavailable' })
    const page = await Page(params())
    expect(isValidElement(page) && page.type).toBe(HomeUnavailable)
  })

  it('cấu hình site lỗi: khối gián đoạn, không đọc nội dung', async () => {
    mocks.loadSite.mockResolvedValue({ kind: 'unavailable' })
    const page = await Page(params())
    expect(isValidElement(page) && page.type).toBe(HomeUnavailable)
    expect(await generateMetadata(params())).toEqual({})
    expect(mocks.loadPolicy).not.toHaveBeenCalled()
  })

  it('locale lạ: không dựng gì', async () => {
    expect(await Page(params('fr'))).toBeNull()
    expect(await generateMetadata(params('fr'))).toEqual({})
  })
})
