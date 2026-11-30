import { heroImage } from '@/features/website-config/hero-images'
import { resolveTemplate } from '@/templates/registry'

export default function ContactRouteLoading() {
  const { contact } = resolveTemplate()
  return <contact.Loading hasImage={heroImage('contact') !== undefined} />
}
