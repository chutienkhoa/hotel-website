import type { TemplateModule } from '../types'
import { fontVariables } from './fonts'
import { HeroBanner } from './HeroBanner'
import { Shell } from './Shell'
import { Unavailable } from './Unavailable'

export const modernTropical: TemplateModule = {
  code: 'modern-tropical',
  themeClassName: 'theme-modern-tropical',
  fontVariables,
  Shell,
  HeroBanner,
  Unavailable,
}
