import type { AppLocale } from '@/i18n/locales'
import type { ComponentType, ReactNode } from 'react'
import type { ContactContent } from '@/features/contact/view-model'
import type { ResultsStart } from '@/features/booking/client/use-booking-results'
import type { BookingMode, RoomExtras } from '@/features/booking/view-model'
import type { LocationContent } from '@/features/content/location-view'
import type { PolicyKind } from '@/features/content/policy'
import type { AboutContent, Text } from '@/features/content/view-model'
import type { HomeContent, RoomsState } from '@/features/home/view-model'
import type { CatalogRoom, MoreRoom, RoomDetail } from '@/features/rooms/view-model'
import type { GalleryPage } from '@/features/website-config/gallery-view'
import type { BookingAction, ContactLink, SiteView } from '@/features/website-config/view-model'
import type { GuestViewProps } from './modern-tropical/booking/checkout/GuestView'
import type { ResultViewProps } from './modern-tropical/booking/checkout/ResultView'
import type { ReviewViewProps } from './modern-tropical/booking/checkout/ReviewView'
import type { HeroProps } from './modern-tropical/HeroBanner'
import type { BookingViewProps } from './modern-tropical/manage-booking/BookingView'
import type { LookupViewProps } from './modern-tropical/manage-booking/LookupView'

/** Hợp đồng của một template: bố cục và theme. Luồng nghiệp vụ nằm ở feature, dùng chung (ADR 002). */
export type TemplateModule = {
  code: string
  themeClassName: string
  /** Biến phông đặt trên `<html>` và tệp khai báo phông riêng của locale (nếu cần). */
  fonts: (locale: AppLocale) => { variables: Record<string, string>; stylesheet?: string }
  Shell: ComponentType<{ site: SiteView; children: ReactNode }>
  HeroBanner: ComponentType<HeroProps>
  Unavailable: ComponentType
  home: HomeTemplate
  rooms: RoomsTemplate
  gallery: GalleryTemplate
  about: AboutTemplate
  location: LocationTemplate
  contact: ContactTemplate
  policy: PolicyTemplate
  booking: BookingTemplate
  manage: ManageTemplate
}

export type ManageTemplate = {
  /** `/manage-booking`: tra cứu, đã gửi và mở liên kết (FE-08 S01–S03). */
  Lookup: ComponentType<LookupViewProps>
  /** `/manage-booking/booking`: chi tiết và hủy đặt phòng (FE-08 S04–S10). */
  Booking: ComponentType<BookingViewProps>
  /** Cấu hình site không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type BookingTemplate = {
  /** `/booking`: thông tin khách và các trạng thái của bước đó (FE-07 M2). */
  Guest: ComponentType<GuestViewProps>
  /** `/booking/review`: xem lại và đồng ý trước khi gửi (FE-07 M3). */
  Review: ComponentType<ReviewViewProps>
  /** `/booking/result`: kết quả, chưa rõ và khôi phục (FE-07 M4, M5). */
  Result: ComponentType<ResultViewProps>
  /** Cấu hình site không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type PolicyTemplate = {
  View: ComponentType<{
    kind: PolicyKind
    /** Vắng khi khách sạn chưa công bố. */
    text?: Text
    contact: SiteView['contact']
  }>
  /** Cấu hình site hoặc nội dung công bố không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type ContactTemplate = {
  View: ComponentType<{
    /** Vắng khi nội dung công bố không đọc được: còn liên hệ, thẻ liên hệ trực tiếp và thông báo gián đoạn. */
    content?: ContactContent
    hotelName: string
    image?: HeroProps['image']
    contact: SiteView['contact']
    /** Khóa công khai Turnstile (FE-09 M4); vắng khi website chưa cấu hình. */
    turnstileSiteKey?: string
  }>
  /** Cấu hình site không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type LocationTemplate = {
  View: ComponentType<{
    /** Vắng khi nội dung công bố không đọc được: còn banner, thẻ liên hệ và thông báo gián đoạn. */
    content?: LocationContent
    hotelName: string
    image?: HeroProps['image']
    contact: SiteView['contact']
  }>
  /** Cấu hình site không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type AboutTemplate = {
  View: ComponentType<{
    content: AboutContent
    hotelName: string
    image?: HeroProps['image']
    contact: ContactLink
  }>
  /** Cấu hình site hoặc nội dung công bố không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type GalleryTemplate = {
  View: ComponentType<{
    gallery: GalleryPage
    hotelName: string
    image?: HeroProps['image']
    contact: ContactLink
  }>
  /** Cấu hình site hoặc thư viện không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type RoomsTemplate = {
  Catalog: ComponentType<{
    rooms: CatalogRoom[]
    hotelName: string
    image?: HeroProps['image']
    contact: ContactLink
    /** Đặt trực tuyến đóng thì thanh tìm vô hiệu. */
    booking: BookingAction
  }>
  /** Trang kết quả: URL `/rooms` có tiêu chí lưu trú. */
  Results: ComponentType<{
    start: ResultsStart
    extras: RoomExtras
    bookingMode: BookingMode
    contact: SiteView['contact']
    hotelName: string
    image?: HeroProps['image']
  }>
  /** `more` do route truyền vào để phần phòng khác stream riêng, không chặn thông tin phòng. */
  Detail: ComponentType<{
    room: RoomDetail
    contact: ContactLink
    bookingOpen: boolean
    cancellation: Pick<SiteView, 'cancellationText' | 'cancellationTextLang'>
    more: ReactNode
  }>
  MoreRooms: ComponentType<{ rooms: MoreRoom[] }>
  /** Chỉ dùng khi tải cả tài liệu. */
  MoreRoomsLoading: ComponentType
  /** Danh mục hoặc chi tiết không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}

export type HomeTemplate = {
  /** `rooms` do route truyền vào để phần phòng stream riêng, không chặn banner. */
  View: ComponentType<{ content: HomeContent; booking: BookingAction; rooms: ReactNode }>
  Rooms: ComponentType<{ state: RoomsState }>
  /** Khối chờ của mục phòng, chỉ dùng khi tải cả tài liệu. */
  RoomsLoading: ComponentType
  /** Nội dung công bố không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}
