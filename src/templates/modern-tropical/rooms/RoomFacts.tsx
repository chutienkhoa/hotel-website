import { Scan, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { classNames } from '@/components/ui/class-names'

/** Sức chứa và diện tích trên một hàng, ngăn bằng vạch dọc (M03). Chưa có diện tích thì chỉ còn sức chứa. */
export function RoomFacts({
  capacity,
  area,
  size,
}: {
  capacity: number
  area?: number
  size: 'card' | 'page'
}) {
  const t = useTranslations('rooms')
  const ui = useTranslations('ui')
  const card = size === 'card'
  const icon = card ? 'size-4' : 'size-[22px]'
  return (
    <p
      className={classNames(
        'flex flex-wrap items-center gap-y-1',
        card ? 'gap-x-2.5 text-[13px] text-muted' : 'gap-x-5 text-base font-medium',
      )}
    >
      <span className={classNames('flex items-center', card ? 'gap-1.5' : 'gap-2.5')}>
        <User aria-hidden className={classNames(icon, !card && 'text-heading')} strokeWidth={1.6} />
        {ui('guests', { count: capacity })}
      </span>
      {area ? (
        <>
          <span aria-hidden className={classNames('w-px bg-border-soft', card ? 'h-3' : 'h-5')} />
          <span className={classNames('flex items-center', card ? 'gap-1.5' : 'gap-2.5')}>
            <Scan
              aria-hidden
              className={classNames(icon, !card && 'text-heading')}
              strokeWidth={1.6}
            />
            {t('area', { area })}
          </span>
        </>
      ) : null}
    </p>
  )
}
