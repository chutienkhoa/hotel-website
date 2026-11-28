import { heroImage } from '@/features/website-config/hero-images'
import { loadSite } from '@/features/website-config/load-site'
import { resolveTemplate } from '@/templates/registry'

// FE-03 chỉ dựng vỏ và banner. Nội dung trang chủ (tìm phòng, điểm nổi bật, phòng, thư viện) thuộc FE-04.
export default async function HomePage() {
  const state = await loadSite()
  // Layout đã hiển thị trạng thái tạm gián đoạn.
  if (state.kind !== 'ready') return null
  const { HeroBanner } = resolveTemplate(state.site.templateCode)
  return (
    <HeroBanner
      title={state.site.hotelName}
      description={state.site.tagline}
      image={heroImage('home')}
      header="transparent"
      size="home"
    />
  )
}
