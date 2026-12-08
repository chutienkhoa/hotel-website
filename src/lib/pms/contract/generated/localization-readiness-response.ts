// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/localization-readiness-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface LocalizationReadinessResponse {
  contentVersion: number
  locales: {
    locale: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko'
    pages: {
      home: boolean
      amenities: boolean
      about: boolean
      gallery: boolean
      location: boolean
      contact: boolean
      terms: boolean
      privacy: boolean
      cancellationPolicy: boolean
    }
    rooms: {
      [k: string]: boolean
    }
  }[]
}
