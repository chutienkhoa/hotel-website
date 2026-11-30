import { render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement } from 'react'
import en from '../../messages/en.json'
import vi from '../../messages/vi.json'

export const MESSAGES = { vi, en }

export function renderIntl(ui: ReactElement, locale: 'vi' | 'en' = 'vi') {
  return render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Ho_Chi_Minh">
      {ui}
    </NextIntlClientProvider>,
  )
}

/** jsdom chưa có `showModal`/`close`. Hành vi thật (giữ focus, Escape) được kiểm ở E2E. */
export function installDialogStub(): void {
  if (typeof HTMLDialogElement.prototype.showModal === 'function') return
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}
