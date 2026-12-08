'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { REQUIRED_LOCALES, type AppLocale } from './locales'

// Danh sách ngôn ngữ được mời chọn là cấu hình instance đọc phía server; layout truyền xuống cho bộ đổi ngôn ngữ.
const PublishedLocales = createContext<readonly AppLocale[]>(REQUIRED_LOCALES)

export function PublishedLocalesProvider({
  locales,
  children,
}: {
  locales: readonly AppLocale[]
  children: ReactNode
}) {
  return <PublishedLocales.Provider value={locales}>{children}</PublishedLocales.Provider>
}

export const usePublishedLocales = () => useContext(PublishedLocales)
