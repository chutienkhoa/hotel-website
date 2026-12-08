import type { ManageTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { BookingView } from './BookingView'
import { LookupView } from './LookupView'

export const manage: ManageTemplate = {
  Lookup: LookupView,
  Booking: BookingView,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
