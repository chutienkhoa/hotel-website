import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { classNames } from './class-names'
import { CONTROL_CLASS, Field, fieldIds, type FieldTextProps } from './Field'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'required'> &
  FieldTextProps & { id?: string; icon?: ReactNode }

export function TextField({ id, label, hint, error, required, icon, className, ...rest }: Props) {
  const generated = useId()
  const inputId = id ?? generated
  const { describedBy } = fieldIds(inputId, hint, error)
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required}>
      <div className="relative">
        {icon ? (
          <span aria-hidden className="pointer-events-none absolute top-3 left-3.5 text-heading">
            {icon}
          </span>
        ) : null}
        <input
          {...rest}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={classNames(CONTROL_CLASS, 'h-11 pr-4', icon ? 'pl-11' : 'pl-4', className)}
        />
      </div>
    </Field>
  )
}
