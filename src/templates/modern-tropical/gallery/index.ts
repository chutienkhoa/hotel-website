import type { GalleryTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { GalleryLoading } from './GalleryLoading'
import { GalleryView } from './GalleryView'

export const gallery: GalleryTemplate = {
  View: GalleryView,
  Loading: GalleryLoading,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
