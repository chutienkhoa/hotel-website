// Nạp `api.js` của Turnstile (FE-09 M4), chỉ khi một biểu mẫu cần xác minh. Tài liệu Cloudflare yêu cầu nạp đúng địa
// chỉ này, không chép hay chuyển tiếp qua website.

export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
export const LOAD_TIMEOUT_MS = 15_000

export type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string
  reset(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | undefined

/** Một thẻ script cho cả tài liệu. Hỏng hoặc quá hạn: bỏ thẻ để lần thử sau nạp lại. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT
    script.async = true
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      loading = undefined
      reject(new Error('Turnstile unavailable'))
    }
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)
    script.onerror = fail
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timer)
      resolve(window.turnstile)
    }
    document.head.append(script)
  })
  return loading
}
