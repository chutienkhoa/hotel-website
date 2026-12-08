// View model công bố của tìm phòng và báo giá, và hợp đồng giữa trình duyệt với hai Route Handler của website.
// Tệp thuần: không import lớp PMS. `roomTypeCode`, mã lỗi gốc, `message` và `requestId` của PMS không có ở đây.

import type { AmenityKey, RoomImage } from '@/features/rooms/view-model'
import type { CriteriaErrors, StayCriteria } from './criteria'
import type { AppLocale } from '@/i18n/locales'

export type BookingMode = 'INSTANT' | 'REQUEST'

/** Giá một đêm của một phòng. `rate`: chuỗi gốc của PMS (để so giá); `price`: đã định dạng để hiện. */
export type NightRate = { date: string; rate: string; price: string }

export type OfferedRoom = {
  slug: string
  name: string
  capacity: number
  area?: number
  image?: RoomImage
  soldOut: boolean
  /** Số lượng tối đa chọn được, do PMS trả. */
  maxSelectable: number
  /** Giá cả kỳ của MỘT phòng (`subtotal`), đã định dạng. */
  price: string
  /**
   * Giá trung bình một đêm của MỘT phòng cho thẻ phòng, đã định dạng và làm tròn: chỉ để hiển thị. Vắng khi PMS
   * không trả đêm nào.
   */
  averagePrice?: string
  nights: NightRate[]
}

/** Phần mô tả đọc từ chi tiết phòng lúc mở trang; tìm lại tại chỗ không đọc lại. */
export type RoomExtra = {
  nameLang?: AppLocale
  description?: string
  descriptionLang?: AppLocale
  amenities: AmenityKey[]
}

export type RoomExtras = Record<string, RoomExtra>

/** Thông tin phòng đã thấy ở kết quả tìm, để bước đặt phòng hiện lại (FE-07 S2). Không phải một phần của báo giá. */
export type RoomFacts = {
  capacity: number
  area?: number
  image?: RoomImage
  description?: string
  descriptionLang?: AppLocale
}

/** Mô tả phòng theo ngôn ngữ trang, theo slug. */
export type RoomDescriptions = Record<string, Pick<RoomFacts, 'description' | 'descriptionLang'>>

export type SearchResult = { stay: StayCriteria; rooms: OfferedRoom[] }

export type QuoteLine = { slug: string; name: string; quantity: number; nights: NightRate[] }

/** Văn bản pháp lý của lời đồng ý ở bước Xem lại. */
export type LegalDocument = 'cancellation' | 'deposit' | 'terms' | 'privacy'

export type QuoteView = {
  quoteId: string
  /**
   * Báo giá niêm phong cho bước đặt phòng (FE-07): trình duyệt chỉ giữ và gửi lại, không đọc được. Vắng khi
   * website chưa cấu hình bí mật đặt phòng.
   */
  token?: string
  /** Số giây còn hiệu lực tính tại server; trình duyệt đếm tiếp bằng đồng hồ của nó. */
  secondsLeft: number
  bookingMode: BookingMode
  lines: QuoteLine[]
  total: string
  cancellation: { revision: number; text: string; lang?: 'vi' }
  /** Văn bản phải đồng ý đang chỉ có bản gốc tiếng Việt; cảnh báo cạnh ô đồng ý (D10). */
  originals: LegalDocument[]
  deposit: {
    policyRevision: number
    required: boolean
    none: boolean
    /** Số tiền cọc đã định dạng; chỉ có khi `required`. */
    amount?: string
    deadlineHours: number
    text: string
    lang?: 'vi'
  }
}

export type StayRule = 'MIN_STAY' | 'MAX_STAY' | 'MIN_LEAD_TIME' | 'MAX_ROOMS'

/** Mọi kết quả không thành công của tìm phòng và báo giá. */
export type BookingProblem =
  | { status: 'limited'; retryAfterSeconds: number }
  | { status: 'invalid'; fields: CriteriaErrors }
  | { status: 'closed' }
  /** PMS lỗi, quá hạn, phản hồi sai; khách thử lại bằng thao tác của mình. */
  | { status: 'unavailable' }
  | { status: 'sold-out'; slug?: string }
  | { status: 'capacity' }
  | { status: 'stay-rule'; rule: StayRule; limit: number }
  | { status: 'not-published' }

export type SearchResponse = { status: 'ok'; result: SearchResult } | BookingProblem
export type QuoteResponse = { status: 'ok'; quote: QuoteView } | BookingProblem

export type SearchRequestBody = StayCriteria & { locale: AppLocale }
export type QuoteRequestBody = SearchRequestBody & {
  rooms: { slug: string; quantity: number }[]
}
