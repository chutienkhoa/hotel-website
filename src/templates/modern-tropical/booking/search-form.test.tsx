import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EMPTY_STAY, type CriteriaErrors } from '@/features/booking/criteria'
import { MESSAGES, renderIntl } from '@/test/render'
import { SearchForm } from './SearchForm'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const render = (variant: 'bar' | 'panel', errors: CriteriaErrors, locale: 'vi' | 'en') =>
  renderIntl(
    <SearchForm
      variant={variant}
      value={EMPTY_STAY}
      errors={errors}
      onChange={() => {}}
      onSubmit={() => undefined}
      action="/rooms"
      submitLabel="Gửi"
    />,
    locale,
  )

/** Chữ lỗi mà một ô mô tả, và thông báo đó có nằm ngay dưới chính ô ấy. */
function errorOf(label: string) {
  const field = screen.getByRole('button', { name: new RegExp(label) })
  const id = field.getAttribute('aria-describedby')
  if (!id) return undefined
  const message = document.getElementById(id)
  expect(field.nextElementSibling).toBe(message)
  return message?.textContent
}

describe.each(['vi', 'en'] as const)('lỗi của biểu mẫu tìm phòng (%s)', (locale) => {
  const { search } = MESSAGES[locale]

  it.each(['bar', 'panel'] as const)('%s: mỗi thông báo ngay dưới ô của nó', (variant) => {
    render(variant, { checkIn: 'required', checkOut: 'required' }, locale)
    expect(errorOf(search.checkIn)).toBe(search.errors.checkInRequired)
    expect(errorOf(search.checkOut)).toBe(search.errors.checkOutRequired)
    expect(errorOf(search.guests)).toBeUndefined()
    // Không thông báo nào lặp hay gộp ở chỗ khác.
    expect(screen.getAllByText(search.errors.checkInRequired)).toHaveLength(1)
    expect(screen.getAllByRole('alert').filter((item) => item.textContent)).toHaveLength(2)
  })

  it('chỉ một ô sai thì chỉ ô đó có thông báo', () => {
    render('bar', { checkOut: 'order' }, locale)
    expect(errorOf(search.checkIn)).toBeUndefined()
    expect(errorOf(search.checkOut)).toBe(search.errors.checkOutOrder)
  })

  it('lỗi người lớn và trẻ em cùng nằm dưới ô số khách', () => {
    render('bar', { adults: 'outOfRange', children: 'outOfRange' }, locale)
    expect(errorOf(search.guests)).toBe(search.errors.adults + search.errors.children)
  })
})
