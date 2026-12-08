'use client'

// Booking Engine của trang kết quả, dùng chung cho mọi template (ADR 002, 033): tìm tại chỗ, đồng bộ URL, lựa
// chọn nhiều phòng và báo giá. Mỗi thao tác hủy lượt trước và bỏ phản hồi cũ; không cache, không tự gọi lại.
// Quay lại trang với tiêu chí và lựa chọn không đổi, báo giá còn hạn thì giữ báo giá (FE-07, D4).

import type { AppLocale } from '@/i18n/locales'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CRITERIA_FIELDS,
  earliestStayErrors,
  hasErrors,
  readSearch,
  sameStay,
  searchQuery,
  type CriteriaErrors,
  type CriteriaField,
  type SelectionLine,
  type SelectionRead,
  type StayCriteria,
} from '../criteria'
import { earliestCheckIn } from '../dates'
import { flowStore } from '../flow/store'
import { isQuoteFor, toHandoff, useBookingHandoff, type BookingHandoff } from '../handoff'
import type { OfferedRoom, RoomExtras, RoomFacts, SearchResponse } from '../view-model'
import { requestQuote, requestSearch } from './api'
import { deadlineIn, secondsUntil } from './countdown'
import {
  applyGuestChange,
  isStale,
  pricesDiffer,
  pruneSelection,
  sameSelection,
  type QuoteState,
  type Shown,
} from './results'

export type ResultsStart = {
  locale: AppLocale
  /** Duy nhất cho mỗi lần server dựng trang: dùng để nhận ra trang phục hồi từ bộ đệm router. */
  renderId: string
  /** `false` khi đã biết đặt phòng đóng: không gọi tìm hay báo giá. */
  open: boolean
  stay: StayCriteria
  errors: CriteriaErrors
  /** Vắng khi tiêu chí sai hoặc đặt phòng đóng. */
  response?: SearchResponse
  selection: SelectionRead
}

type State = {
  draft: StayCriteria
  errors: CriteriaErrors
  /** Tiêu chí của lượt tìm mới nhất (đang chạy hoặc đã xong). */
  requested: StayCriteria
  shown?: Shown
  searching: boolean
  selection: SelectionLine[]
  selectionDropped: boolean
  quote: QuoteState
  priceUpdated: boolean
}

const IDLE: QuoteState = { phase: 'idle' }
/** Các trang đã gắn trong phiên trình duyệt này. */
const seenRenders = new Set<string>()

const shownFor = (stay: StayCriteria, response: SearchResponse): Shown => ({
  stay,
  response,
  wait: response.status === 'limited' ? deadlineIn(response.retryAfterSeconds) : undefined,
})

/** D4: báo giá đang giữ còn dùng được cho đúng ngôn ngữ, tiêu chí và lựa chọn này. */
function keptQuote(
  locale: ResultsStart['locale'],
  stay: StayCriteria,
  selection: readonly SelectionLine[],
): BookingHandoff | undefined {
  const flow = flowStore.get()
  const quote = flow.locale === locale ? flow.quote : undefined
  return quote && isQuoteFor(quote, stay, selection) && secondsUntil(quote.expires) > 0
    ? quote
    : undefined
}

const readyFrom = (kept: BookingHandoff): QuoteState => ({
  phase: 'ready',
  quote: kept.quote,
  expires: kept.expires,
})

/** Thông tin hiện lại ở bước đặt phòng, của đúng các phòng trong báo giá. */
function roomFacts(
  rooms: readonly OfferedRoom[],
  selection: readonly SelectionLine[],
  extras: RoomExtras,
): Record<string, RoomFacts> {
  return Object.fromEntries(
    rooms
      .filter((room) => selection.some((line) => line.slug === room.slug))
      .map((room) => {
        const extra = extras[room.slug]
        const facts: RoomFacts = {
          capacity: room.capacity,
          area: room.area,
          image: room.image,
          description: extra?.description,
          descriptionLang: extra?.descriptionLang,
        }
        return [room.slug, facts]
      }),
  )
}

function initialState(start: ResultsStart): State {
  const { stay, response } = start
  const base: State = {
    draft: stay,
    errors: start.errors,
    requested: stay,
    searching: false,
    selection: start.selection.lines,
    selectionDropped: false,
    quote: IDLE,
    priceUpdated: false,
  }
  if (!response) return base
  if (response.status === 'invalid') return { ...base, errors: response.fields }
  if (response.status !== 'ok') return { ...base, shown: shownFor(stay, response) }
  const pruned = pruneSelection(start.selection.lines, response.result.rooms)
  const kept = keptQuote(start.locale, stay, pruned.lines)
  return {
    ...base,
    shown: shownFor(stay, response),
    selection: pruned.lines,
    selectionDropped: pruned.changed || start.selection.dropped,
    quote: kept ? readyFrom(kept) : IDLE,
  }
}

/** Đổi URL tại chỗ: Next đồng bộ `useSearchParams`, không gọi server. Giữ nguyên tiền tố ngôn ngữ. */
function writeUrl(stay: StayCriteria, lines: SelectionLine[], mode: 'pushState' | 'replaceState') {
  const query = searchQuery(stay, lines)
  if (window.location.search.slice(1) === query) return
  window.history[mode](null, '', `${window.location.pathname}?${query}`)
}

type SearchOptions = {
  selection?: SelectionLine[]
  history?: 'pushState' | 'replaceState'
  /** Làm mới danh sách sau báo giá: giữ trang, không hiện khung chờ. */
  refresh?: 'price' | 'refused'
  /** Tìm lại vì khách quay lại trang (không đổi gì): giữ báo giá còn dùng được (D4). */
  keep?: boolean
}

export function useBookingResults(start: ResultsStart, extras: RoomExtras = {}) {
  const { locale, open } = start
  const { setHandoff } = useBookingHandoff(locale)
  const [state, setState] = useState(() => initialState(start))
  const [restored] = useState(() => seenRenders.has(start.renderId))
  const latest = useRef(state)
  const alive = useRef(true)
  const first = useRef(true)
  const searchRun = useRef({ id: 0, abort: undefined as AbortController | undefined })
  const quoteRun = useRef({ id: 0, abort: undefined as AbortController | undefined })

  const update = useCallback((change: (current: State) => Partial<State>) => {
    latest.current = { ...latest.current, ...change(latest.current) }
    setState(latest.current)
  }, [])

  /** Báo giá đang có hoặc đang chờ không còn hiệu lực (BR6-03). */
  const dropQuote = useCallback(() => {
    quoteRun.current.id += 1
    quoteRun.current.abort?.abort()
    setHandoff(undefined)
    update(() => ({ quote: IDLE, priceUpdated: false }))
  }, [setHandoff, update])

  /**
   * Chỉ số khách đổi mà kết quả đang hiện còn dùng được (`applyGuestChange`): áp dụng ngay, giữ lựa chọn và số
   * lượng, không gọi PMS, không tự lấy báo giá. Không thì giữ trạng thái "tiêu chí đã đổi". `true` khi đã áp dụng.
   */
  const applyGuests = useCallback((): boolean => {
    const { draft, shown, selection, searching } = latest.current
    if (searching) return false
    const applied = applyGuestChange(draft, shown, selection, !earliestStayErrors(draft))
    if (!applied) return false
    update(() => ({ shown: applied, requested: applied.stay }))
    writeUrl(applied.stay, selection, 'replaceState')
    return true
  }, [update])

  const search = useCallback(
    async (stay: StayCriteria, { selection, history, refresh, keep }: SearchOptions = {}) => {
      const run = searchRun.current
      const id = (run.id += 1)
      run.abort?.abort()
      const abort = (run.abort = new AbortController())
      const kept = keep ? keptQuote(locale, stay, selection ?? latest.current.selection) : undefined
      if (!refresh) {
        if (kept) update(() => ({ quote: readyFrom(kept), priceUpdated: false }))
        else dropQuote()
        update((s) => ({
          requested: stay,
          searching: true,
          errors: {},
          selection: selection ?? s.selection,
          selectionDropped: false,
        }))
      }
      const response = await requestSearch({ ...stay, locale }, abort.signal)
      if (id !== searchRun.current.id || !alive.current) return

      if (response.status === 'invalid') {
        if (refresh) return
        const fields = hasErrors(response.fields) ? response.fields : undefined
        update((s) => ({
          searching: false,
          errors: fields ?? {},
          shown: fields ? s.shown : shownFor(stay, { status: 'unavailable' }),
        }))
        return
      }
      if (response.status !== 'ok') {
        // Làm mới thất bại: giữ danh sách đang xem.
        if (refresh) return
        update(() => ({ searching: false, shown: shownFor(stay, response) }))
        if (history) writeUrl(stay, latest.current.selection, history)
        return
      }
      const pruned = pruneSelection(latest.current.selection, response.result.rooms)
      // Giá đã đổi mà lựa chọn không còn khớp thì báo giá vừa nhận cũng bỏ; báo giá giữ lại cũng vậy.
      if ((refresh === 'price' || kept) && pruned.changed) dropQuote()
      update(() => ({
        searching: false,
        shown: shownFor(stay, response),
        selection: pruned.lines,
        selectionDropped: refresh ? false : pruned.changed,
      }))
      if (history) writeUrl(stay, pruned.lines, history)
      // Khách đổi số khách trong lúc đang tìm.
      if (!refresh) applyGuests()
    },
    [applyGuests, dropQuote, locale, update],
  )

  /** URL là nguồn của tiêu chí: Back, Forward, trang phục hồi. */
  const query = useSearchParams().toString()
  useEffect(() => {
    alive.current = true
    const mounting = first.current
    first.current = false
    if (mounting) seenRenders.add(start.renderId)
    if (!open) return
    const read = readSearch(new URLSearchParams(window.location.search), earliestCheckIn())
    if (read.kind === 'none') return
    const current = latest.current
    // Trang phục hồi từ bộ đệm router: không hiện tồn phòng cũ.
    const stale = (mounting && restored) || !sameStay(read.stay, current.requested)
    if (stale) {
      update(() => ({ draft: read.stay }))
      if (read.kind === 'invalid') {
        searchRun.current.id += 1
        dropQuote()
        update(() => ({
          requested: read.stay,
          errors: read.errors,
          shown: undefined,
          searching: false,
          selection: read.selection.lines,
        }))
        return
      }
      void search(read.stay, {
        selection: read.selection.lines,
        history: 'replaceState',
        keep: true,
      })
      return
    }
    // Trang mới dựng cho tiêu chí hoặc lựa chọn khác: báo giá đang giữ không còn hiệu lực (BR6-03).
    if (mounting && !keptQuote(locale, current.requested, current.selection)) setHandoff(undefined)
    if (current.shown?.response.status !== 'ok' || current.searching) return
    const wanted = pruneSelection(read.selection.lines, current.shown.response.result.rooms).lines
    if (mounting) {
      // Chuẩn hóa lựa chọn trên URL theo kết quả. Ghi trễ một nhịp: Next gắn `history` ở effect của tổ tiên,
      // chạy SAU effect này; ghi ngay sẽ xóa trạng thái của mục lịch sử và Back không dựng lại trang.
      setTimeout(() => {
        const { shown, selection } = latest.current
        if (alive.current && shown) writeUrl(shown.stay, selection, 'replaceState')
      }, 0)
    } else if (!sameSelection(wanted, current.selection)) {
      dropQuote()
      update(() => ({ selection: wanted }))
    }
  }, [query, open, restored, start.renderId, locale, search, setHandoff, dropQuote, update])

  useEffect(() => {
    alive.current = true
    // Khôi phục từ bộ nhớ của trình duyệt (bfcache): phòng trống có thể đã cũ.
    const onShow = (event: PageTransitionEvent) => {
      const { shown, requested } = latest.current
      if (event.persisted && open && shown) void search(requested, { keep: true })
    }
    window.addEventListener('pageshow', onShow)
    return () => {
      alive.current = false
      window.removeEventListener('pageshow', onShow)
    }
  }, [open, search])

  const setDraft = useCallback(
    (patch: Partial<StayCriteria>) => {
      dropQuote()
      update((s) => {
        const errors = { ...s.errors }
        for (const field of Object.keys(patch) as CriteriaField[]) delete errors[field]
        return { draft: { ...s.draft, ...patch }, errors }
      })
      applyGuests()
    },
    [applyGuests, dropQuote, update],
  )

  /** Trả ô sai đầu tiên để đặt focus; không gọi PMS khi tiêu chí sai (AC-F6-02). */
  const submit = useCallback((): CriteriaField | undefined => {
    const { draft } = latest.current
    const errors = earliestStayErrors(draft)
    if (errors) {
      dropQuote()
      update(() => ({ errors }))
      return CRITERIA_FIELDS.find((field) => errors[field])
    }
    if (open) void search(draft, { history: 'pushState' })
    return undefined
  }, [dropQuote, open, search, update])

  const retrySearch = useCallback(() => {
    const { shown, searching } = latest.current
    if (!open || searching || !shown || (shown.wait && secondsUntil(shown.wait) > 0)) return
    void search(shown.stay, { history: 'replaceState', keep: true })
  }, [open, search])

  const setQuantity = useCallback(
    (slug: string, quantity: number) => {
      const { shown, selection, searching } = latest.current
      // Đang tìm: danh sách sắp thay; đổi URL của tiêu chí cũ lúc này sẽ hủy lượt tìm mới.
      if (searching || shown?.response.status !== 'ok') return
      const others = selection.filter((line) => line.slug !== slug)
      const next = pruneSelection(
        quantity > 0 ? [...others, { slug, quantity }] : others,
        shown.response.result.rooms,
      ).lines
      dropQuote()
      update(() => ({ selection: next, selectionDropped: false }))
      // Số khách đang chờ tìm lại có thể vừa đủ chỗ với lựa chọn mới.
      if (!applyGuests()) writeUrl(shown.stay, next, 'replaceState')
    },
    [applyGuests, dropQuote, update],
  )

  const getQuote = useCallback(async () => {
    const { shown, searching, quote, selection, draft } = latest.current
    if (
      !open ||
      shown?.response.status !== 'ok' ||
      searching ||
      quote.phase === 'loading' ||
      selection.length === 0 ||
      isStale(draft, shown) ||
      (quote.phase === 'problem' && quote.wait && secondsUntil(quote.wait) > 0)
    ) {
      return
    }
    const run = quoteRun.current
    const id = (run.id += 1)
    run.abort?.abort()
    const abort = (run.abort = new AbortController())
    const { stay } = shown
    setHandoff(undefined)
    update(() => ({ quote: { phase: 'loading' }, priceUpdated: false }))
    const response = await requestQuote({ ...stay, locale, rooms: selection }, abort.signal)
    if (id !== quoteRun.current.id || !alive.current) return

    if (response.status === 'ok') {
      const expires = deadlineIn(response.quote.secondsLeft)
      const current = latest.current.shown?.response
      const changed = current?.status === 'ok' && pricesDiffer(response.quote, current.result.rooms)
      setHandoff(
        toHandoff(stay, response.quote, expires),
        roomFacts(shown.response.result.rooms, selection, extras),
      )
      update(() => ({
        quote: { phase: 'ready', quote: response.quote, expires },
        priceUpdated: changed,
      }))
      if (changed) void search(stay, { refresh: 'price', history: 'replaceState' })
      return
    }
    if (response.status === 'invalid' && hasErrors(response.fields)) {
      update(() => ({ quote: IDLE, errors: response.fields }))
      return
    }
    if (response.status === 'closed') {
      update(() => ({ quote: IDLE, shown: shownFor(stay, response) }))
      return
    }
    update(() => ({
      quote: {
        phase: 'problem',
        problem: response,
        wait: response.status === 'limited' ? deadlineIn(response.retryAfterSeconds) : undefined,
      },
    }))
    if (response.status === 'sold-out' || response.status === 'not-published') {
      void search(stay, { refresh: 'refused', history: 'replaceState' })
    }
  }, [extras, locale, open, search, setHandoff, update])

  return {
    ...state,
    stale: isStale(state.draft, state.shown),
    closed: !open || state.shown?.response.status === 'closed',
    setDraft,
    submit,
    retrySearch,
    setQuantity,
    getQuote,
    clearQuote: dropQuote,
  }
}

export type BookingResults = ReturnType<typeof useBookingResults>
