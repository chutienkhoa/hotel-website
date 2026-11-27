import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import en from '../../../messages/en.json'
import vi from '../../../messages/vi.json'
import FoundationPage from './page'

function renderPage(locale: 'vi' | 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'vi' ? vi : en}>
      <FoundationPage />
    </NextIntlClientProvider>,
  )
}

describe('trang nền tảng', () => {
  it('hiển thị tiêu đề và mô tả bằng tiếng Việt', () => {
    renderPage('vi')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(vi.foundation.title)
    expect(screen.getByText(vi.foundation.description)).toBeTruthy()
  })

  it('hiển thị tiêu đề và mô tả bằng tiếng Anh', () => {
    renderPage('en')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(en.foundation.title)
    expect(screen.getByText(en.foundation.description)).toBeTruthy()
  })

  it('có điều hướng đổi ngôn ngữ với hai liên kết tường minh tới từng locale', () => {
    renderPage('vi')
    const nav = screen.getByRole('navigation', { name: vi.foundation.languageLabel })
    const links = Array.from(nav.querySelectorAll('a'))
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/vi', '/en'])
    expect(links.map((a) => a.getAttribute('lang'))).toEqual(['vi', 'en'])
  })
})
