import { ChevronDown } from 'lucide-react'
import { useId, type SelectHTMLAttributes } from 'react'
import { classNames } from './class-names'
import { CONTROL_CLASS, Field, fieldIds, type FieldTextProps } from './Field'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'required'> &
  FieldTextProps & { id?: string; options: ReadonlyArray<{ value: string; label: string }> }

export function SelectField({ id, label, hint, error, required, options, ...rest }: Props) {
  const generated = useId()
  const inputId = id ?? generated
  const { describedBy } = fieldIds(inputId, hint, error)
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required}>
      <div className="relative">
        <select
          {...rest}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={classNames(CONTROL_CLASS, 'h-11 appearance-none pr-10 pl-4', rest.className)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-3 right-3 size-5" />
      </div>
    </Field>
  )
}
