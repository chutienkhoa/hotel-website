import type { ReactNode } from 'react'
import type { HomeContent } from '@/features/home/view-model'
import type { BookingAction } from '@/features/website-config/view-model'
import { BannerDock } from '../BannerDock'
import { StandaloneSearch } from '../booking/StandaloneSearch'
import { HeroBanner } from '../HeroBanner'
import { GallerySection } from './GallerySection'
import { HighlightsStrip } from './HighlightsStrip'
import { LocationSection } from './LocationSection'
import { StorySection } from './StorySection'

/** Trang chủ theo M01: thứ tự mục cố định, mục không có dữ liệu thì tự ẩn. */
export function HomeView({
  content,
  booking,
  rooms,
}: {
  content: HomeContent
  booking: BookingAction
  rooms: ReactNode
}) {
  return (
    <>
      <HeroBanner
        title={content.hero.title}
        eyebrow={content.hero.eyebrow}
        description={content.hero.description}
        slogan={content.hero.slogan}
        lang={{
          title: content.hero.titleLang,
          eyebrow: content.hero.eyebrowLang,
          description: content.hero.descriptionLang,
          slogan: content.hero.sloganLang,
        }}
        image={content.hero.image}
        size="home"
        overlap
      />
      <BannerDock className="pb-6 xl:pb-8">
        <StandaloneSearch booking={booking} />
      </BannerDock>
      <HighlightsStrip items={content.highlights} />
      {rooms}
      <StorySection
        about={content.about}
        aboutLang={content.aboutLang}
        amenities={content.amenities}
      />
      <GallerySection images={content.gallery} />
      {content.location ? <LocationSection location={content.location} /> : null}
    </>
  )
}
