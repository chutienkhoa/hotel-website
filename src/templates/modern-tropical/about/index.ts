import type { AboutTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { AboutView } from './AboutView'

export const about: AboutTemplate = {
  View: AboutView,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
