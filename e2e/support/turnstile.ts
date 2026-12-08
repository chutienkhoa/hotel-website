// `api.js` giả của Turnstile cho trình duyệt E2E (FE-09 M4): giữ đúng kích thước của widget thật (65px, hoặc 150×140
// khi hẹp; cao 0px khi `interaction-only` tự xác minh) và phát token cho Siteverify giả. Test đổi hành vi bằng
// `window.__turnstile`; `interactive` hiện widget và chỉ phát token khi được bấm.
import type { BrowserContext } from '@playwright/test'

export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com'
/** Request bên thứ ba duy nhất website được phép tạo trên luồng đặt phòng. */
export const TURNSTILE_SCRIPT_URL = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`

const STUB = `
(() => {
  const widgets = new Map()
  let next = 0
  const issue = (id) => {
    const widget = widgets.get(id)
    if (!widget) return
    const { options } = widget
    const mode = window.__turnstile ?? 'pass'
    if (mode === 'wait' || mode === 'interactive') return
    if (mode === 'error') return options['error-callback']('600010')
    options.callback('fake|' + mode + '|' + options.action + '|' + crypto.randomUUID())
  }
  const later = (id) => setTimeout(() => issue(id), 30)
  window.turnstile = {
    render(container, options) {
      const id = 'stub-' + (next += 1)
      const box = document.createElement('div')
      box.dataset.stubAction = options.action
      box.dataset.stubSize = options.size
      box.dataset.stubLanguage = options.language
      box.style.cssText = options.size === 'compact'
        ? 'width:150px;height:140px;background:#eee'
        : 'width:100%;min-width:300px;height:65px;background:#eee'
      if ((window.__turnstile ?? 'pass') === 'interactive') {
        box.onclick = () => options.callback('fake|pass|' + options.action + '|' + crypto.randomUUID())
      } else if (options.appearance === 'interaction-only') {
        box.style.height = '0'
      }
      container.append(box)
      widgets.set(id, { options, box })
      later(id)
      return id
    },
    reset(id) { later(id) },
    remove(id) { widgets.get(id)?.box.remove(); widgets.delete(id) },
  }
})()
`

export async function stubTurnstile(context: BrowserContext): Promise<void> {
  await context.route(`${TURNSTILE_ORIGIN}/**`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: STUB }),
  )
}
