'use client'

import { MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { MapFallback } from './MapFallback'

/** Quá thời gian này mà không tới được Google thì coi là bản đồ không tải được. */
export const MAP_TIMEOUT_MS = 15_000

/**
 * Bản đồ nhúng Google (ADR 029). `iframe` chỉ được dựng khi ô bản đồ tới gần màn hình, nên ngoài màn hình thì
 * website chưa gọi Google (`loading="lazy"` của trình duyệt giữ khoảng cách quá xa). Khung của `iframe` không cho
 * biết nó tải lỗi (trang lỗi cũng phát `load`), nên cùng lúc website gửi một yêu cầu `no-cors`, không cookie tới
 * đúng địa chỉ đó: bị chặn, mất mạng hay quá hạn thì thay bằng khối thông báo có nút mở bản đồ. Nút "Chỉ đường"
 * trong thẻ liên hệ không phụ thuộc bản đồ và không phụ thuộc JavaScript.
 */
export function MapEmbed({
  src,
  title,
  directionsUrl,
}: {
  src: string
  title: string
  directionsUrl?: string
}) {
  const t = useTranslations('location.map')
  const frame = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [failed, setFailed] = useState<string>()

  useEffect(() => {
    const box = frame.current
    if (!box) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let start: ReturnType<typeof setTimeout> | undefined
    let left = false

    const load = () => {
      setNear(true)
      timer = setTimeout(() => controller.abort(), MAP_TIMEOUT_MS)
      fetch(src, { mode: 'no-cors', credentials: 'omit', signal: controller.signal })
        .catch(() => {
          if (!left) setFailed(src)
        })
        .finally(() => clearTimeout(timer))
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(
            (entries) => {
              if (!entries.some((entry) => entry.isIntersecting)) return
              observer?.disconnect()
              load()
            },
            { rootMargin: '200px' },
          )
    if (observer) observer.observe(box)
    // Trình duyệt không có `IntersectionObserver`: tải ngay sau khi gắn.
    else start = setTimeout(load, 0)

    return () => {
      left = true
      observer?.disconnect()
      clearTimeout(start)
      clearTimeout(timer)
      controller.abort()
    }
  }, [src])

  if (failed === src) {
    return <MapFallback message={t('failed')} directionsUrl={directionsUrl} announce />
  }
  return (
    <div ref={frame} className="absolute inset-0">
      {/* Nằm dưới `iframe`: thấy được cho tới khi bản đồ vẽ xong. */}
      <p className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[15px] text-muted">
        <MapPin aria-hidden className="size-8" strokeWidth={1.4} />
        {t('loading')}
      </p>
      {near ? (
        <iframe
          src={src}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          // Đủ cho bản đồ nhúng chạy và mở Google Maps ở thẻ mới; không cho điều hướng trang của khách.
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          allowFullScreen
          className="relative size-full border-0"
        />
      ) : null}
    </div>
  )
}
