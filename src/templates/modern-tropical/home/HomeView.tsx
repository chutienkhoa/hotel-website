import type { ReactNode } from 'react'
import type { HomeContent } from '@/features/home/view-model'
import { HeroBanner } from '../HeroBanner'
import { GallerySection } from './GallerySection'
import { HighlightsStrip } from './HighlightsStrip'
import { LocationSection } from './LocationSection'
import { SearchBar } from './SearchBar'
import { StorySection } from './StorySection'

/** Trang chủ theo M01: thứ tự mục cố định, mục không có dữ liệu thì tự ẩn. */
export function HomeView({ content, rooms }: { content: HomeContent; rooms: ReactNode }) {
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
        header="transparent"
        size="home"
        dock={<SearchBar />}
      />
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
