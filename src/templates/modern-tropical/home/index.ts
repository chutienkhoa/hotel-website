import type { HomeTemplate } from '../../types'
import { HomeUnavailable } from './HomeUnavailable'
import { HomeView } from './HomeView'
import { RoomsSection } from './RoomsSection'
import { RoomsLoading } from './RoomsLoading'

export const home: HomeTemplate = {
  View: HomeView,
  Rooms: RoomsSection,
  RoomsLoading,
  Unavailable: HomeUnavailable,
}
