'use client'

// Một widget Turnstile gắn với một biểu mẫu (FE-09 M4). Token chỉ ở bộ nhớ trang, dùng một lần: sau mỗi lần gửi gọi
// `reset`, hoặc để widget được gỡ rồi dựng lại.

import { LOCALES } from '@/i18n/locales'
import { isAppLocale } from '@/i18n/messages'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChallengeAction } from '../actions'
import { loadTurnstile, type TurnstileApi } from './load-script'

/** `flexible` cần tối thiểu 300px; hẹp hơn dùng `compact` (150×140) để không tràn. */
export const FLEXIBLE_MIN_WIDTH = 300

export type ChallengeState =
  /** Chưa xong: đang nạp hoặc chờ khách. */
  | 'waiting'
  | 'verified'
  /** Token hết hạn; widget đang xác minh lại. */
  | 'expired'
  /** Xác minh không thành công; khách thử lại được. */
  | 'error'
  /** Không nạp hoặc không chạy được dịch vụ xác minh. */
  | 'unavailable'

export function useTurnstile({
  siteKey,
  action,
  language,
}: {
  /** Vắng: website chưa cấu hình, coi như không xác minh được. */
  siteKey: string | undefined
  action: ChallengeAction
  language: string
}) {
  const [container, setContainer] = useState<HTMLElement | null>(null)
  const [state, setState] = useState<ChallengeState>('waiting')
  const [token, setToken] = useState<string>()
  // Widget `interaction-only` cao 0px khi tự xác minh; có chiều cao nghĩa là Cloudflare đang hiện nó cho khách.
  const [shown, setShown] = useState(false)
  // Tăng để dựng lại widget (sau lỗi nạp, hoặc khi bề rộng đổi nhóm kích thước).
  const [round, setRound] = useState(0)
  const widget = useRef<{ api: TurnstileApi; id: string }>(undefined)

  useEffect(() => {
    if (!siteKey || !container) return
    let cancelled = false
    const narrow = () => container.clientWidth < FLEXIBLE_MIN_WIDTH
    const compact = narrow()
    const clear = (next: ChallengeState) => {
      setToken(undefined)
      setState(next)
    }
    const render = (api: TurnstileApi) => {
      if (cancelled) return
      const id = api.render(container, {
        sitekey: siteKey,
        action,
        // Mã ngôn ngữ của Cloudflare khác mã của website ở `zh-CN`.
        language: isAppLocale(language) ? LOCALES[language].turnstile : language,
        theme: 'light',
        appearance: 'interaction-only',
        size: compact ? 'compact' : 'flexible',
        'response-field': false,
        callback: (value: string) => {
          setToken(value)
          setState('verified')
        },
        'expired-callback': () => clear('expired'),
        'timeout-callback': () => {
          clear('expired')
          api.reset(id)
        },
        'error-callback': (code: unknown) => {
          // Chỉ mã số của Cloudflare (ví dụ 110200: tên miền không được phép) để chẩn đoán cấu hình. Giá trị khác
          // dạng thì không ghi: không token, khóa hay dữ liệu khách nào lọt vào console.
          const value = String(code)
          console.warn(`[turnstile] widget error ${/^\d{1,12}$/.test(value) ? value : 'unknown'}`)
          clear('error')
          return true
        },
        'unsupported-callback': () => clear('unavailable'),
      })
      widget.current = { api, id }
    }
    const failed = () => {
      if (!cancelled) clear('unavailable')
    }
    const start = (api: TurnstileApi) => {
      try {
        render(api)
      } catch {
        failed()
      }
    }
    // Đã nạp từ trước thì dựng ngay, không chờ thêm một nhịp.
    if (window.turnstile) start(window.turnstile)
    else loadTurnstile().then(start, failed)
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            setShown(container.clientHeight > 0)
            if (container.clientWidth > 0 && narrow() !== compact) setRound((value) => value + 1)
          })
    observer?.observe(container)
    return () => {
      cancelled = true
      observer?.disconnect()
      if (widget.current) widget.current.api.remove(widget.current.id)
      widget.current = undefined
      setShown(false)
      clear('waiting')
    }
  }, [siteKey, container, action, language, round])

  const reset = useCallback(() => {
    setToken(undefined)
    setState('waiting')
    if (widget.current) widget.current.api.reset(widget.current.id)
    else setRound((value) => value + 1)
  }, [])

  const current = siteKey ? state : ('unavailable' as const)
  return {
    /** Gắn vào phần tử chứa widget. */
    ref: setContainer,
    state: current,
    /** Widget đang hiện cho khách. */
    shown,
    /** Khối xác minh có thứ nhìn thấy (widget hoặc thông báo lỗi) nên cần khoảng cách. */
    occupied: shown || current === 'error' || current === 'unavailable',
    token,
    reset,
  }
}

export type Challenge = ReturnType<typeof useTurnstile>
