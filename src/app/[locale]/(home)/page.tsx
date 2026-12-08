import type { Metadata } from 'next'
import { Suspense, type ComponentType } from 'react'
import { loadHome, loadRoomHighlights } from '@/features/home/load-home'
import type { RoomsState } from '@/features/home/view-model'
import { isDocumentLoad } from '@/features/navigation/document-load'
import { pageMetadata } from '@/features/seo/eligibility'
import { metaDescription } from '@/features/seo/metadata'
import { loadSite } from '@/features/website-config/load-site'
import { bookingAction } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

type Props = { params: Promise<{ locale: string }> }

/** Chỉ trang chủ có đủ dữ liệu công bố mới được lập chỉ mục; còn lại giữ `noindex` của layout. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const home = await loadHome(state.site, locale)
  if (home.kind !== 'ready') return {}
  const { site } = state
  return pageMetadata({
    locale,
    path: '/',
    title: site.hotelName,
    siteName: site.hotelName,
    description: metaDescription(home.content.about, site.tagline),
    image: home.content.hero.image?.src,
  })
}

async function Rooms({
  state,
  View,
}: {
  state: Promise<RoomsState>
  View: ComponentType<{ state: RoomsState }>
}) {
  return <View state={await state} />
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params
  // Locale lạ: layout đã gọi `notFound()`.
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  // Chuyển trang client-side không render lại layout, nên trang tự hiện gián đoạn trong vỏ đã tải. Khi mở
  // trực tiếp, layout thay cả trang bằng trạng thái tạm gián đoạn và không dựng phần này.
  if (state.kind !== 'ready') {
    const { home: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { home: template } = resolveTemplate(state.site.templateCode)
  const home = await loadHome(state.site, locale)
  if (home.kind !== 'ready') return <template.Unavailable />
  const streamed = await isDocumentLoad()
  const rooms = loadRoomHighlights(locale)
  return (
    <template.View
      content={home.content}
      booking={bookingAction(state.site)}
      rooms={
        // Phòng cần thêm tối đa 4 lời gọi PMS. Tải tài liệu: stream riêng để banner hiện trước. Chuyển trang
        // client-side: chờ đủ, trang đang mở được giữ nguyên tới lúc đó.
        streamed ? (
          <Suspense fallback={<template.RoomsLoading />}>
            <Rooms state={rooms} View={template.Rooms} />
          </Suspense>
        ) : (
          <template.Rooms state={await rooms} />
        )
      }
    />
  )
}
