import type { PolicyTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { PolicyView } from './PolicyView'

export const policy: PolicyTemplate = {
  View: PolicyView,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
