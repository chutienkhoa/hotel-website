import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { classNames } from '@/components/ui/class-names'

const STEPS = ['guest', 'review', 'result'] as const
export type BookingStep = (typeof STEPS)[number]

/** Thanh ba bước (Cổng 5). Mobile chỉ hiện chữ của bước đang đứng; trình đọc màn hình vẫn đọc đủ tên. */
export function BookingSteps({ current }: { current: BookingStep }) {
  const t = useTranslations('booking.checkout')
  const at = STEPS.indexOf(current)
  return (
    <ol aria-label={t('stepsLabel')} className="flex w-full items-center gap-2 md:gap-3">
      {STEPS.map((step, index) => {
        const done = index < at
        const active = index === at
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={classNames('flex items-center gap-2 md:gap-3', index > 0 && 'flex-1')}
          >
            {index > 0 ? (
              <span
                aria-hidden
                className={classNames('h-px flex-1', index <= at ? 'bg-primary' : 'bg-border-soft')}
              />
            ) : null}
            <span
              aria-hidden
              className={classNames(
                'flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold md:size-10',
                active && 'border-primary bg-primary text-on-primary',
                done && 'border-primary bg-surface-card text-primary',
                !active && !done && 'border-border-soft bg-surface text-text',
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <span
              className={classNames(
                'text-sm whitespace-nowrap md:text-[15px]',
                active ? 'font-semibold text-primary' : 'max-md:sr-only',
              )}
            >
              {t(`steps.${step}`)}
              {done ? <span className="sr-only">{` (${t('stepDone')})`}</span> : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
