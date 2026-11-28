// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/website-content-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface WebsiteContentResponse {
  contentVersion: number
  templateCode: string
  publishedAt: string
  content: WebsiteContentPublished
}
/**
 * BE-05: the published presentation text. Every field is always present; a text may be null (not written), highlights may be empty. heroTitle is never null or empty: publishing is refused without it (WebsitePublishReadiness).
 */
export interface WebsiteContentPublished {
  tagline: string | null
  aboutText: string | null
  heroTitle: string
  heroCtaLabel: string | null
  highlights: string[]
  mapUrl: string | null
  receptionHours: string | null
  privacyText: string | null
  termsText: string | null
  displayDomain: string | null
}
