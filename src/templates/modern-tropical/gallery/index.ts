import type { GalleryTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { GalleryView } from './GalleryView'

export const gallery: GalleryTemplate = {
  View: GalleryView,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
