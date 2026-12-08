import type { LocationTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { LocationView } from './LocationView'

export const location: LocationTemplate = {
  View: LocationView,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
