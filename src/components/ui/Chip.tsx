import type { ButtonHTMLAttributes } from 'react'
import { classNames } from './class-names'

/** Chip lọc theo M10: bo tròn hết; đang chọn nền xanh. */
export function Chip({
  selected,
  className,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'aria-pressed'> & { selected: boolean }) {
  return (
    <button
      {...rest}
      type="button"
      aria-pressed={selected}
      className={classNames(
        'inline-flex min-h-11 min-w-28 items-center justify-center rounded-full border px-8 text-sm font-medium transition-colors',
        selected
          ? 'border-primary bg-primary text-on-primary'
          : 'border-control-border/40 bg-surface text-text hover:border-primary',
        className,
      )}
    />
  )
}
