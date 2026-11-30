import { heroImage } from '@/features/website-config/hero-images'
import { resolveTemplate } from '@/templates/registry'

export default function AboutRouteLoading() {
  const { about } = resolveTemplate()
  return <about.Loading hasImage={heroImage('about') !== undefined} />
}
