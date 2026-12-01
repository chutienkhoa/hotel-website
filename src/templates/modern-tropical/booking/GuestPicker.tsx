'use client'

// Chọn số khách (S2, G6): bảng nổi rộng 300 từ 768, hộp thoại ở màn hẹp.

import { useTranslations } from 'next-intl'
import { useRef, type RefObject } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import { Dialog } from '@/components/ui/Dialog'
import { GUEST_LIMITS, type StayCriteria } from '@/features/booking/criteria'
import { FROM_TABLET, useDismiss, useMediaQuery } from './hooks'
import { Stepper } from './Stepper'

type Props = {
  stay: StayCriteria
  onChange: (patch: Partial<StayCriteria>) => void
  onClose: (returnFocus: boolean) => void
  anchor: RefObject<HTMLElement | null>
  /** Vị trí ngang của bảng nổi. */
  className: string
}

function Lines({ stay, onChange }: Pick<Props, 'stay' | 'onChange'>) {
  const t = useTranslations('search')
  return (
    <>
      {(['adults', 'children'] as const).map((field) => {
        const { min, max } = GUEST_LIMITS[field]
        return (
          <div key={field} className="flex items-center justify-between gap-3 py-2">
            <p>
              <span className="block font-semibold text-heading">{t(field)}</span>
              <span className="block text-[13px] text-muted">{t('range', { min, max })}</span>
            </p>
            <Stepper
              label={t(field)}
              value={stay[field]}
              min={min}
              max={max}
              onChange={(value) => onChange({ [field]: value })}
            />
          </div>
        )
      })}
    </>
  )
}

export function GuestPicker(props: Props) {
  const t = useTranslations('search')
  const wide = useMediaQuery(FROM_TABLET)
  const popover = useRef<HTMLDivElement>(null)
  useDismiss(wide, [popover, props.anchor], props.onClose)

  if (!wide) {
    return (
      <Dialog
        open
        title={t('guests')}
        onClose={() => props.onClose(true)}
        actions={<Button onClick={() => props.onClose(true)}>{t('done')}</Button>}
      >
        <Lines {...props} />
      </Dialog>
    )
  }
  return (
    <div
      ref={popover}
      role="dialog"
      tabIndex={-1}
      aria-label={t('guests')}
      className={classNames(
        'absolute top-full z-40 mt-2 w-75 max-w-[calc(100vw-2rem)] rounded-panel border border-border-soft bg-surface-card p-4 text-left text-text shadow-panel',
        props.className,
      )}
    >
      <Lines {...props} />
      <button
        type="button"
        className={buttonClass({}, 'mt-2 w-full')}
        onClick={() => props.onClose(true)}
      >
        {t('done')}
      </button>
    </div>
  )
}
