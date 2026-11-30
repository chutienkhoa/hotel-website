import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { endNavigation, reportLocation, startNavigation } from '@/features/navigation/pending'
import { MESSAGES, renderIntl } from '@/test/render'
import { NavigationSpinner } from './NavigationSpinner'

const spinner = () => screen.queryByRole('progressbar')

afterEach(() => act(async () => endNavigation()))

describe('spinner chuyển trang', () => {
  it('chỉ có khi đang chờ; không chữ, không phần trăm, có nhãn cho trình đọc', async () => {
    reportLocation('/rooms')
    const { container } = renderIntl(<NavigationSpinner />)
    expect(container.innerHTML).toBe('')

    await act(async () => startNavigation('/about'))
    expect(spinner()?.getAttribute('aria-label')).toBe(MESSAGES.vi.states.loading)
    expect(spinner()?.hasAttribute('aria-valuenow')).toBe(false)
    expect(spinner()?.textContent).toBe('')
    expect(spinner()?.className).toBe('mt-spinner')

    await act(async () => reportLocation('/about'))
    expect(spinner()).toBeNull()
  })
})
