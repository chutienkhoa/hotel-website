// Widget Turnstile giả cho test component (FE-09 M4): phát token ngay khi dựng và sau mỗi lần `reset`.
import { vi } from 'vitest'

type Options = {
  action: string
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': (code: string) => boolean
}

export function stubTurnstileWidget({ auto = true } = {}) {
  let issued = 0
  const widgets = new Map<string, Options>()
  const issue = (options: Options) => options.callback(`widget-token-${(issued += 1)}`)
  const api = {
    render: vi.fn((_container: HTMLElement, options: Record<string, unknown>) => {
      const id = `widget-${widgets.size + 1}`
      widgets.set(id, options as unknown as Options)
      if (auto) issue(options as unknown as Options)
      return id
    }),
    reset: vi.fn((id: string) => {
      const options = widgets.get(id)
      if (auto && options) issue(options)
    }),
    remove: vi.fn(),
  }
  window.turnstile = api
  return {
    ...api,
    /** Tùy chọn của widget dựng sau cùng, để test tự gọi các callback. */
    latest: () => [...widgets.values()].at(-1)!,
  }
}
