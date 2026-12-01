'use client'

// Thanh tìm phòng ở trang chủ và danh mục (S1): chuyển sang trang kết quả; không gọi PMS tại chỗ.

import { useLocale, useTranslations } from 'next-intl'
import { useStaySearch } from '@/features/booking/client/use-stay-search'
import { BookingClosedNotice } from '@/features/website-config/BookingClosedNotice'
import type { BookingAction } from '@/features/website-config/view-model'
import { routing } from '@/i18n/routing'
import { localeHref } from '../navigation'
import { SearchCard } from './SearchCard'
import { SearchForm } from './SearchForm'

export function StandaloneSearch({ booking }: { booking: BookingAction }) {
  const t = useTranslations('search')
  const locale = useLocale()
  const search = useStaySearch()
  const closed = booking.kind === 'contact' ? booking : undefined
  return (
    <>
      <SearchCard>
        <h2 className="sr-only">{t('title')}</h2>
        <SearchForm
          variant="bar"
          value={search.draft}
          errors={search.errors}
          onChange={search.setDraft}
          onSubmit={search.submit}
          action={localeHref('/rooms', locale, routing.defaultLocale)}
          disabled={Boolean(closed)}
          submitLabel={t('submit')}
        />
      </SearchCard>
      {closed ? (
        <div className="mx-auto mt-3 w-full max-w-[1093px]">
          <BookingClosedNotice action={closed} />
        </div>
      ) : null}
    </>
  )
}
