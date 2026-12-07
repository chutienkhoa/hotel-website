import { afterEach, describe, expect, it, vi } from 'vitest'
import { LOAD_TIMEOUT_MS, loadTurnstile, TURNSTILE_SCRIPT } from './load-script'

const scripts = () => [...document.querySelectorAll(`script[src="${TURNSTILE_SCRIPT}"]`)]
const api = { render: () => 'w', reset() {}, remove() {} }

afterEach(() => {
  vi.useRealTimers()
  scripts().forEach((script) => script.remove())
  delete window.turnstile
})

describe('nạp api.js (FE-09 M4)', () => {
  it('lỗi hoặc quá hạn: bỏ thẻ, lần sau nạp lại; nạp được thì dùng chung một thẻ', async () => {
    const failing = loadTurnstile()
    scripts()[0]!.dispatchEvent(new Event('error'))
    await expect(failing).rejects.toThrow()
    expect(scripts()).toHaveLength(0)

    vi.useFakeTimers()
    const slow = loadTurnstile()
    const rejected = expect(slow).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS)
    await rejected
    expect(scripts()).toHaveLength(0)

    const first = loadTurnstile()
    const second = loadTurnstile()
    expect(scripts()).toHaveLength(1)
    window.turnstile = api
    scripts()[0]!.dispatchEvent(new Event('load'))
    await expect(first).resolves.toBe(api)
    await expect(second).resolves.toBe(api)
  })
})
