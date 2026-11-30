import { heroImage } from '@/features/website-config/hero-images'
import { resolveTemplate } from '@/templates/registry'

export default function LocationRouteLoading() {
  const { location } = resolveTemplate()
  return <location.Loading hasImage={heroImage('location') !== undefined} />
}
