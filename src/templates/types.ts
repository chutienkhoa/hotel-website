import type { ComponentType, ReactNode } from 'react'
import type { SiteView } from '@/features/website-config/view-model'
import type { HeroProps } from './modern-tropical/HeroBanner'

/** Hợp đồng của một template: bố cục và theme. Luồng nghiệp vụ nằm ở feature, dùng chung (ADR 002). */
export type TemplateModule = {
  code: string
  themeClassName: string
  fontVariables: Record<string, string>
  Shell: ComponentType<{ site: SiteView; children: ReactNode }>
  HeroBanner: ComponentType<HeroProps>
  Unavailable: ComponentType
}
