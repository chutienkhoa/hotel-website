import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { fieldIds } from './Field'
import { classNames } from './class-names'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & {
  id?: string
  label: ReactNode
  error?: string
  /** `start`: nhãn nhiều dòng — ô vuông đứng cạnh dòng chữ đầu tiên (giãn dòng 24). */
  align?: 'center' | 'start'
}

export function CheckboxField({ id, label, error, align = 'center', ...rest }: Props) {
  const top = align === 'start'
  const generated = useId()
  const inputId = id ?? generated
  const { errorId, describedBy } = fieldIds(inputId, undefined, error)
  return (
    <div>
      <label
        htmlFor={inputId}
        // Đệm dọc 10 giữ đích chạm một dòng đủ 44.
        className={classNames(
          'flex min-h-11 cursor-pointer gap-3',
          top ? 'items-start py-2.5' : 'items-center',
        )}
      >
        <input
          {...rest}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={classNames(describedBy, rest['aria-describedby']) || undefined}
          // Ô cao 20 trong dòng 24: hạ 2 để nằm giữa dòng đầu.
          className={classNames('size-5 shrink-0 accent-primary', top && 'mt-0.5')}
        />
        <span>{label}</span>
      </label>
      {error ? (
        <p id={errorId} className="text-sm text-danger-strong">
          {error}
        </p>
      ) : null}
    </div>
  )
}
