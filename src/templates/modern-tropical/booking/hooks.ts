'use client'

import { useCallback, useEffect, useSyncExternalStore, type RefObject } from 'react'

const never = () => () => {}

/** `true` sau khi trang đã gắn vào React; trước đó (và khi không có JavaScript) dùng điều khiển của trình duyệt. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', changed)
      return () => list.removeEventListener('change', changed)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Mốc tablet của Tailwind (`md`). */
export const FROM_TABLET = '(width >= 48rem)'
/** Mốc desktop hai cột của Tailwind (`xl`). */
export const FROM_DESKTOP = '(width >= 80rem)'

/**
 * Bảng nổi không modal: đóng bằng Escape (trả focus), khi bấm ra ngoài hoặc khi focus rời khỏi bảng. `inside`:
 * vùng được coi là của bảng, gồm cả nút mở.
 */
export function useDismiss(
  open: boolean,
  inside: readonly RefObject<HTMLElement | null>[],
  close: (returnFocus: boolean) => void,
): void {
  useEffect(() => {
    if (!open) return
    const outside = (target: EventTarget | null) =>
      target instanceof Node && !inside.some((ref) => ref.current?.contains(target))
    const onPointer = (event: PointerEvent) => {
      if (outside(event.target)) close(false)
    }
    const onFocus = (event: FocusEvent) => {
      const { target } = event
      // Safari không focus nút được bấm mà đưa focus lên phần tử tổ tiên (`<main>`): đó không phải rời bảng.
      const ancestor =
        target instanceof Node &&
        inside.some((ref) => ref.current !== null && target.contains(ref.current))
      if (!ancestor && outside(target)) close(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close(true)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('keydown', onKey)
    }
  })
}
