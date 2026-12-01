import type { RoomsTemplate } from '../../types'
import { ResultsView } from '../booking/ResultsView'
import { HomeUnavailable } from '../home/HomeUnavailable'
import { MoreRooms, MoreRoomsLoading } from './MoreRooms'
import { RoomDetailView } from './RoomDetailView'
import { RoomsCatalog } from './RoomsCatalog'

export const rooms: RoomsTemplate = {
  Catalog: RoomsCatalog,
  Results: ResultsView,
  Detail: RoomDetailView,
  MoreRooms,
  MoreRoomsLoading,
  // Khối gián đoạn trong vỏ dùng chung với trang chủ.
  Unavailable: HomeUnavailable,
}
