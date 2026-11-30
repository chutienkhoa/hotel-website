'use client'

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'

export type TabItem = { key: string; label: string; content: ReactNode }

/**
 * Tab theo mẫu WAI-ARIA, kích hoạt ngay khi chuyển bằng phím mũi tên, Home, End. Nội dung mọi tab được server
 * dựng sẵn; tab không chọn chỉ bị ẩn. `aside` đứng cạnh nội dung từ desktop và không đổi theo tab (M03).
 */
export function Tabs({
  label,
  items,
  aside,
}: {
  label: string
  items: TabItem[]
  aside?: ReactNode
}) {
  const id = useId()
  const [selected, setSelected] = useState(items[0]?.key)
  const current = items.some((item) => item.key === selected) ? selected : items[0]?.key

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex((item) => item.key === current)
    const last = items.length - 1
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key]
    const item = next === undefined ? undefined : items[next]
    if (!item) return
    event.preventDefault()
    setSelected(item.key)
    document.getElementById(`${id}-tab-${item.key}`)?.focus()
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        // Không phải vùng cuộn: đường kẻ vẽ bằng bóng trong để viền tab đang chọn đè lên mà không cần lề âm;
        // màn rất hẹp thì chữ tab xuống dòng.
        className="flex shadow-[inset_0_-1px_0_var(--ds-border-soft)] xl:w-[73%]"
      >
        {items.map((item) => (
          <button
            key={item.key}
            id={`${id}-tab-${item.key}`}
            type="button"
            role="tab"
            aria-selected={item.key === current}
            aria-controls={`${id}-panel-${item.key}`}
            tabIndex={item.key === current ? 0 : -1}
            onClick={() => setSelected(item.key)}
            className="min-h-12 min-w-0 cursor-pointer border-b-2 border-transparent px-4 text-[15px] leading-tight font-semibold text-heading -outline-offset-2 hover:border-border-soft aria-selected:border-primary md:px-6 md:text-base"
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-6 xl:grid-cols-2 xl:gap-12">
        <div className="min-w-0">
          {items.map((item) => (
            <div
              key={item.key}
              id={`${id}-panel-${item.key}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${item.key}`}
              hidden={item.key !== current}
              tabIndex={0}
            >
              {item.content}
            </div>
          ))}
        </div>
        {aside}
      </div>
    </div>
  )
}
