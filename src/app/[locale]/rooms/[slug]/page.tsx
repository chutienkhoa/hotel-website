import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Suspense, type ComponentType } from 'react'
import { isDocumentLoad } from '@/features/navigation/document-load'
import { loadMoreRooms, loadRoom } from '@/features/rooms/load-rooms'
import type { MoreRoom } from '@/features/rooms/view-model'
import { pageMetadata } from '@/features/seo/eligibility'
import { metaDescription } from '@/features/seo/metadata'
import { loadSite } from '@/features/website-config/load-site'
import { contactLink } from '@/features/website-config/view-model'
import { isAppLocale } from '@/i18n/messages'
import { resolveTemplate } from '@/templates/registry'

// KHÔNG đặt `loading.tsx` ở đây hay phía trên: phản hồi sẽ stream với 200 trước khi `notFound()` chạy, và
// chuyển trang client-side sẽ thay trang đang mở bằng khung chờ.
type Props = { params: Promise<{ locale: string; slug: string }> }

/** Cùng lời gọi với trang (adapter gộp trong một lần render). Không đọc được thì giữ `noindex`. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isAppLocale(locale)) return {}
  const state = await loadSite(locale)
  if (state.kind !== 'ready') return {}
  const result = await loadRoom(slug, locale)
  if (result.kind !== 'ready') return {}
  const { room } = result
  const { hotelName } = state.site
  const t = await getTranslations({ locale, namespace: 'rooms.detail' })
  return {
    title: room.name,
    ...(await pageMetadata({
      locale,
      path: `/rooms/${room.slug}`,
      title: room.name,
      siteName: hotelName,
      description: metaDescription(
        room.description,
        t('metaDescription', { room: room.name, hotel: hotelName }),
      ),
      image: room.shareImage,
    })),
  }
}

async function More({
  rooms,
  View,
}: {
  rooms: Promise<MoreRoom[]>
  View: ComponentType<{ rooms: MoreRoom[] }>
}) {
  return <View rooms={await rooms} />
}

export default async function RoomPage({ params }: Props) {
  const { locale, slug } = await params
  if (!isAppLocale(locale)) return null
  const state = await loadSite(locale)
  if (state.kind !== 'ready') {
    const { rooms: fallback } = resolveTemplate()
    return <fallback.Unavailable />
  }
  const { rooms: template } = resolveTemplate(state.site.templateCode)
  // Đọc trước mọi `<Suspense>` để phòng không tồn tại trả đúng mã 404.
  const result = await loadRoom(slug, locale)
  if (result.kind === 'not-found') notFound()
  if (result.kind !== 'ready') return <template.Unavailable />
  const { cancellationText, cancellationTextLang } = state.site
  const streamed = await isDocumentLoad()
  const more = loadMoreRooms(result.room.slug, locale)
  return (
    <template.Detail
      room={result.room}
      contact={contactLink(state.site.contact)}
      bookingOpen={state.site.bookingEnabled}
      cancellation={{ cancellationText, cancellationTextLang }}
      more={
        // Tải tài liệu: phần phòng khác stream riêng. Chuyển trang client-side: chờ đủ rồi mới thay trang.
        streamed ? (
          <Suspense fallback={<template.MoreRoomsLoading />}>
            <More rooms={more} View={template.MoreRooms} />
          </Suspense>
        ) : (
          <template.MoreRooms rooms={await more} />
        )
      }
    />
  )
}
