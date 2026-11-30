import { heroImage } from '@/features/website-config/hero-images'
import { resolveTemplate } from '@/templates/registry'

export default function GalleryRouteLoading() {
  const { gallery } = resolveTemplate()
  return <gallery.Loading hasImage={heroImage('gallery') !== undefined} />
}
