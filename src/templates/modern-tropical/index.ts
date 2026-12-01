import type { TemplateModule } from '../types'
import { about } from './about'
import { checkout } from './booking/checkout'
import { contact } from './contact'
import { fontVariables } from './fonts'
import { gallery } from './gallery'
import { HeroBanner } from './HeroBanner'
import { home } from './home'
import { location } from './location'
import { manage } from './manage-booking'
import { policy } from './policy'
import { rooms } from './rooms'
import { Shell } from './Shell'
import { Unavailable } from './Unavailable'

export const modernTropical: TemplateModule = {
  code: 'modern-tropical',
  themeClassName: 'theme-modern-tropical',
  fontVariables,
  Shell,
  HeroBanner,
  Unavailable,
  home,
  rooms,
  gallery,
  about,
  location,
  contact,
  policy,
  booking: checkout,
  manage,
}
