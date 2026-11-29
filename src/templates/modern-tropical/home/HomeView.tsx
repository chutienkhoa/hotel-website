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
        description={content.hero.description}
        image={content.hero.image}
        header="transparent"
        size="home"
        dock={<SearchBar />}
      />
      <HighlightsStrip items={content.highlights} />
      {rooms}
      <StorySection about={content.about} amenities={content.amenities} />
      <GallerySection images={content.gallery} />
      {content.location ? <LocationSection location={content.location} /> : null}
    </>
  )
}
