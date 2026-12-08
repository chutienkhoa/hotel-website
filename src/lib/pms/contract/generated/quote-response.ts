// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/quote-response.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

/**
 * BE-17: the deposit policy revision the guest accepts at submit and what it requires for this basket. No bank detail. In REQUEST mode the block keeps the policy but required is false and requiredAmount is "0" (BE-18 Q-01).
 */
export type QuoteDeposit = {
  policyRevision: number
  type: 'NONE' | 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FULL'
  percentage?: string
  fixedAmount?: string
  required: boolean
  /**
   * A whole amount (no decimals) as a plain decimal string, for example a deposit in VND (numeric(19,0) in the PMS).
   */
  requiredAmount: string
  currency: 'VND' | 'USD'
  depositDeadlineHours: number
  graceMinutes: number
  text: string
  /**
   * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
   */
  textLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
}

export interface QuoteResponse {
  quote: {
    quoteId: string
    currency: 'VND' | 'USD'
    total: string
    bookingMode: 'INSTANT' | 'REQUEST'
    cancellationPolicy: CancellationPolicy
    deposit: QuoteDeposit
    /**
     * @minItems 1
     */
    rooms: [
      {
        /**
         * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
         */
        roomTypeCode: string
        quantity: number
        /**
         * @minItems 1
         */
        nightlyBreakdown: [NightlyRate, ...NightlyRate[]]
      },
      ...{
        /**
         * The immutable PMS V1 room_type.code, verbatim (RoomTypeCreateRequest: not blank, at most 64 characters, no whitespace, no lowercase letter). This schema is a deliberate superset of the V1 rule so that no valid existing code is rejected: it enforces length and ASCII whitespace only; the PMS applies the full V1 rule (including no lowercase) with exact-match lookup. Never put the code in a URL path or query: the public URL identifier is the slug.
         */
        roomTypeCode: string
        quantity: number
        /**
         * @minItems 1
         */
        nightlyBreakdown: [NightlyRate, ...NightlyRate[]]
      }[],
    ]
    expiresAt: string
    /**
     * WEB-I18N-01: only on a version 2 quote. The publication and the language of the terms and privacy texts the guest can open.
     */
    documents?: {
      contentVersion: number | null
      terms: {
        /**
         * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
         */
        textLocale: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
      }
      privacy: {
        /**
         * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
         */
        textLocale: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
      }
    }
  }
}
export interface CancellationPolicy {
  revision: number
  freeCancellationHours: 24 | 48 | 72
  text: string
  /**
   * WEB-I18N-01: the language of a legal text (the approved translation of the page language, else the Vietnamese original). Absent or null when there is no text.
   */
  textLocale?: 'vi' | 'en' | 'ja' | 'zh-CN' | 'ko' | null
}
export interface NightlyRate {
  date: string
  rate: string
}
