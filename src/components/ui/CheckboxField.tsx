import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { fieldIds } from './Field'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & {
  id?: string
  label: ReactNode
  error?: string
}

export function CheckboxField({ id, label, error, ...rest }: Props) {
  const generated = useId()
  const inputId = id ?? generated
  const { errorId, describedBy } = fieldIds(inputId, undefined, error)
  return (
    <div>
      <label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          {...rest}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="size-5 shrink-0 accent-primary"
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
