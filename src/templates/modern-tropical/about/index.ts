import type { AboutTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { AboutLoading } from './AboutLoading'
import { AboutView } from './AboutView'

export const about: AboutTemplate = {
  View: AboutView,
  Loading: AboutLoading,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
