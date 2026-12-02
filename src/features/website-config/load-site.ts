import 'server-only'
import { connection } from 'next/server'
import { fallbackLang } from '@/features/localization/content'
import type { AppLocale } from '@/i18n/messages'
import { getSiteConfig, type SiteConfigLocalized } from '@/lib/pms'
import { pagePmsContext } from '@/lib/request/pms-context'
import type { SiteView } from './view-model'

export type SiteState = { kind: 'ready'; site: SiteView } | { kind: 'unavailable' }

const optional = (value: string) => (value.trim() === '' ? undefined : value.trim())

/** Chỉ lấy trường giao diện cần. Thiếu dữ liệu thiết yếu (tên khách sạn) thì không dựng vỏ. */
export function toSiteView(config: SiteConfigLocalized): SiteView | undefined {
  const hotelName = optional(config.hotelName)
  if (!hotelName) return undefined
  return {
    hotelName,
    tagline: optional(config.tagline),
    taglineLang: fallbackLang(config.localization, 'tagline'),
    templateCode: config.template,
    bookingEnabled: config.bookingEnabled,
    bookingMode: config.bookingMode,
    contact: {
      phone: optional(config.contact.phone),
      email: optional(config.contact.email),
      address: optional(config.contact.address),
    },
    cancellationText: optional(config.cancellationPolicy?.text ?? ''),
    cancellationTextLang: fallbackLang(config.localization, 'cancellationPolicy.text'),
  }
}

/**
 * Cấu hình công bố theo ngôn ngữ cho một lần render. Adapter giữ bản đọc được 60 giây và, khi PMS trả `429`, phục vụ
 * bản cũ tối đa 5 phút (STG-WEB-BUG-03, thay PO-4). Không có bản nào dùng được, hoặc lỗi khác (500, mất kết nối, phản hồi
 * sai, chưa xuất bản) thì là "tạm gián đoạn". Trong một lần render adapter gộp các lời gọi giống nhau.
 */
export async function loadSite(locale: AppLocale): Promise<SiteState> {
  // Buộc render theo request: bản build không bao giờ gọi PMS.
  await connection()
  const result = await getSiteConfig(locale, await pagePmsContext())
  if (!result.ok) return { kind: 'unavailable' }
  const site = toSiteView(result.data)
  return site ? { kind: 'ready', site } : { kind: 'unavailable' }
}
