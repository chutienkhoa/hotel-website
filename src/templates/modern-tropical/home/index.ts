import type { HomeTemplate } from '../../types'
import { HomeLoading, RoomsLoading } from './HomeLoading'
import { HomeUnavailable } from './HomeUnavailable'
import { HomeView } from './HomeView'
import { RoomsSection } from './RoomsSection'

export const home: HomeTemplate = {
  View: HomeView,
  Rooms: RoomsSection,
  RoomsLoading,
  Loading: HomeLoading,
  Unavailable: HomeUnavailable,
}
