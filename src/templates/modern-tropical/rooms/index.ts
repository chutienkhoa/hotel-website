import type { RoomsTemplate } from '../../types'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { CatalogLoading } from './CatalogLoading'
import { MoreRooms, MoreRoomsLoading } from './MoreRooms'
import { RoomDetailView } from './RoomDetailView'
import { RoomsCatalog } from './RoomsCatalog'

export const rooms: RoomsTemplate = {
  Catalog: RoomsCatalog,
  CatalogLoading,
  Detail: RoomDetailView,
  MoreRooms,
  MoreRoomsLoading,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
