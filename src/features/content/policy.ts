// Ba trang chính sách (ADR 031). Tệp thuần: chỉ import kiểu; template chỉ nhận các kiểu này.

import type { AppLocale } from '@/i18n/locales'
import type { Text } from './view-model'

export type PolicyKind = 'privacy' | 'terms' | 'cancellation'

export const POLICY_PATHS: Record<PolicyKind, string> = {
  privacy: '/privacy',
  terms: '/terms',
  cancellation: '/cancellation-policy',
}

/**
 * Văn bản chính sách đã công bố, giữ nguyên xuống dòng. `null`, rỗng hoặc chỉ khoảng trắng là chưa công bố:
 * không có nội dung thay thế, và với chính sách hủy thì không bao giờ hiểu là miễn phí.
 */
export function policyText(value: string | null | undefined, lang?: AppLocale): Text | undefined {
  const text = value?.trim()
  return text ? { text, ...(lang ? { lang } : {}) } : undefined
}
