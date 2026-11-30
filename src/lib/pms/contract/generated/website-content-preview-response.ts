// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/website-content-preview-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface WebsiteContentPreviewResponse {
  preview: true
  draftVersion: number
  templateCode: string
  content: WebsiteContentDraft
}
/**
 * BE-05: the saved draft text shown by a preview. Every field is always present; a text may be null, heroTitle included (a draft need not have one).
 */
export interface WebsiteContentDraft {
  tagline: string | null
  aboutText: string | null
  heroTitle: string | null
  heroCtaLabel: string | null
  highlights: string[]
  mapUrl: string | null
  receptionHours: string | null
  privacyText: string | null
  termsText: string | null
  displayDomain: string | null
}
