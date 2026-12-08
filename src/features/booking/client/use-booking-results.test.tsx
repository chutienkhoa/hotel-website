import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { searchQuery, type SelectionLine, type StayCriteria } from '../criteria'
import { addDays, earliestCheckIn } from '../dates'
import type { OfferedRoom } from '../view-model'
import { requestQuote, requestSearch } from './api'
import { useBookingResults, type ResultsStart } from './use-booking-results'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}))
vi.mock('./api', () => ({
  requestSearch: vi.fn(),
  requestQuote: vi.fn(async () => ({ status: 'unavailable' })),
}))

const room = (slug: string, capacity: number): OfferedRoom => ({
  slug,
  name: slug,
  capacity,
  soldOut: false,
  maxSelectable: 5,
  price: '1',
  nights: [],
})
const ROOMS = [room('single-room', 1), room('double-room', 2), room('family-room', 4)]
const IN = addDays(earliestCheckIn(), 10)
const OUT = addDays(IN, 2)
const STAY: StayCriteria = { checkIn: IN, checkOut: OUT, adults: 2, children: 0 }

let renders = 0
function mount(stay: StayCriteria, lines: SelectionLine[]) {
  window.history.replaceState(null, '', `/rooms?${searchQuery(stay, lines)}`)
  const start: ResultsStart = {
    locale: 'vi',
    renderId: `test-${(renders += 1)}`,
    open: true,
    stay,
    errors: {},
    response: { status: 'ok', result: { stay, rooms: ROOMS } },
    selection: { lines, dropped: false },
  }
  return renderHook(() => useBookingResults(start))
}

const url = () => new URLSearchParams(window.location.search)
const guestsInUrl = () => [url().get('adults'), url().get('children')]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout'] })
})
afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.mocked(requestSearch).mockClear()
  vi.mocked(requestQuote).mockClear()
})

describe('đổi số khách tại trang kết quả', () => {
  it('PO: 2 → 1 người lớn, 1 phòng đơn: áp dụng ngay, giữ lựa chọn, URL đồng bộ, không gọi tìm', async () => {
    const single = [{ slug: 'single-room', quantity: 1 }]
    const { result } = mount(STAY, single)
    act(() => result.current.setDraft({ adults: 1 }))

    expect(result.current.stale).toBe(false)
    expect(result.current.draft.adults).toBe(1)
    expect(result.current.requested.adults).toBe(1)
    expect(result.current.shown?.stay.adults).toBe(1)
    const response = result.current.shown?.response
    expect(response?.status === 'ok' && response.result.stay.adults).toBe(1)
    expect(result.current.selection).toEqual(single)
    expect(guestsInUrl()).toEqual(['1', '0'])
    expect(url().getAll('room')).toEqual(['single-room:1'])
    expect(url().get('checkIn')).toBe(IN)
    expect(requestSearch).not.toHaveBeenCalled()
    // Không tự lấy báo giá; khách bấm thì báo giá mang số khách mới.
    expect(requestQuote).not.toHaveBeenCalled()
    await act(() => result.current.getQuote())
    expect(requestQuote).toHaveBeenCalledTimes(1)
    expect(vi.mocked(requestQuote).mock.calls[0]![0]).toEqual({
      ...STAY,
      adults: 1,
      locale: 'vi',
      rooms: single,
    })
    expect(requestSearch).not.toHaveBeenCalled()
  })

  it('tăng hoặc giảm khách trong sức chứa thì áp dụng; vượt thì giữ "tiêu chí đã đổi"', () => {
    const { result } = mount({ ...STAY, adults: 1 }, [{ slug: 'double-room', quantity: 1 }])
    act(() => result.current.setDraft({ children: 1 }))
    expect(result.current.stale).toBe(false)
    expect(guestsInUrl()).toEqual(['1', '1'])

    act(() => result.current.setDraft({ children: 2 }))
    expect(result.current.stale).toBe(true)
    expect(result.current.shown?.stay.children).toBe(1)
    expect(guestsInUrl()).toEqual(['1', '1'])
    // Không tự bỏ hay đổi phòng đã chọn.
    expect(result.current.selection).toEqual([{ slug: 'double-room', quantity: 1 }])

    act(() => result.current.setDraft({ children: 0 }))
    expect(result.current.stale).toBe(false)
    expect(guestsInUrl()).toEqual(['1', '0'])
    expect(requestSearch).not.toHaveBeenCalled()
  })

  it('quay về tiêu chí ban đầu: áp dụng khi lựa chọn đủ chỗ, không thì phải tìm lại', () => {
    const double = mount(STAY, [{ slug: 'double-room', quantity: 1 }]).result
    act(() => double.current.setDraft({ adults: 1 }))
    act(() => double.current.setDraft({ adults: 2 }))
    expect(double.current.stale).toBe(false)
    expect(guestsInUrl()).toEqual(['2', '0'])

    // Lựa chọn ban đầu đã không đủ chỗ cho 2 khách; PMS sẽ từ chối khi báo giá.
    const single = mount(STAY, [{ slug: 'single-room', quantity: 1 }]).result
    act(() => single.current.setDraft({ adults: 1 }))
    act(() => single.current.setDraft({ adults: 2 }))
    expect(single.current.stale).toBe(true)
    expect(guestsInUrl()).toEqual(['1', '0'])
    expect(requestSearch).not.toHaveBeenCalled()
  })

  it('thêm phòng làm lựa chọn đủ chỗ thì áp dụng số khách đang chờ', () => {
    const { result } = mount({ ...STAY, adults: 1 }, [{ slug: 'single-room', quantity: 1 }])
    act(() => result.current.setDraft({ adults: 2 }))
    expect(result.current.stale).toBe(true)
    act(() => result.current.setQuantity('double-room', 1))
    expect(result.current.stale).toBe(false)
    expect(guestsInUrl()).toEqual(['2', '0'])
    expect(url().getAll('room')).toEqual(['single-room:1', 'double-room:1'])
    expect(requestSearch).not.toHaveBeenCalled()
  })

  it('đổi ngày vẫn phải tìm lại, kể cả khi cũng đổi số khách', () => {
    const { result } = mount(STAY, [{ slug: 'family-room', quantity: 1 }])
    act(() => result.current.setDraft({ checkOut: addDays(OUT, 1) }))
    expect(result.current.stale).toBe(true)
    act(() => result.current.setDraft({ adults: 3 }))
    expect(result.current.stale).toBe(true)
    expect(result.current.shown?.stay).toEqual(STAY)
    expect(url().get('checkOut')).toBe(OUT)
    expect(guestsInUrl()).toEqual(['2', '0'])
    expect(requestSearch).not.toHaveBeenCalled()
  })
})
