import type { ContactTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { ContactLoading } from './ContactLoading'
import { ContactView } from './ContactView'

export const contact: ContactTemplate = {
  View: ContactView,
  Loading: ContactLoading,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
