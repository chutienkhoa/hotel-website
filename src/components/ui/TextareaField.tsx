'use client'

import { useId, useState, type TextareaHTMLAttributes } from 'react'
import { CONTROL_CLASS, Field, fieldIds, type FieldTextProps } from './Field'
import { classNames } from './class-names'

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'required'> &
  FieldTextProps & {
    id?: string
    /** Chữ của bộ đếm khi cần định dạng theo ngôn ngữ; mặc định `số / trần`. */
    counter?: (length: number, max: number) => string
  }

export function TextareaField({
  id,
  label,
  hint,
  error,
  required,
  maxLength,
  counter,
  ...rest
}: Props) {
  const generated = useId()
  const inputId = id ?? generated
  const { describedBy } = fieldIds(inputId, hint, error)
  const [typed, setTyped] = useState(String(rest.defaultValue ?? '').length)
  // Ô có điều khiển: đếm theo giá trị đang truyền vào.
  const length = rest.value === undefined ? typed : String(rest.value).length
  return (
    <Field id={inputId} label={label} hint={hint} error={error} required={required}>
      <textarea
        rows={4}
        {...rest}
        id={inputId}
        required={required}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          setTyped(event.target.value.length)
          rest.onChange?.(event)
        }}
        className={classNames(CONTROL_CLASS, 'px-4 py-3', rest.className)}
      />
      {maxLength ? (
        <p aria-hidden className="mt-1 text-right text-sm text-muted">
          {counter ? counter(length, maxLength) : `${length} / ${maxLength}`}
        </p>
      ) : null}
    </Field>
  )
}
