import type { ComponentType, ReactNode } from 'react'
import type { HomeContent, RoomsState } from '@/features/home/view-model'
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
  home: HomeTemplate
}

export type HomeTemplate = {
  /** `rooms` do route truyền vào để phần phòng stream riêng, không chặn banner. */
  View: ComponentType<{ content: HomeContent; rooms: ReactNode }>
  Rooms: ComponentType<{ state: RoomsState }>
  RoomsLoading: ComponentType
  Loading: ComponentType
  /** Nội dung công bố không đọc được: trạng thái gián đoạn bên trong vỏ. */
  Unavailable: ComponentType
}
