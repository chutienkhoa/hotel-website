import type { BookingTemplate } from '../../../types'
import { Unavailable } from '../../Unavailable'
import { GuestView } from './GuestView'
import { ResultView } from './ResultView'
import { ReviewView } from './ReviewView'

export const checkout: BookingTemplate = {
  Guest: GuestView,
  Review: ReviewView,
  Result: ResultView,
  Unavailable,
}
