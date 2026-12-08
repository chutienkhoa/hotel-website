'use client'

// Mã QR chuyển khoản (PMS-WEB-03 M5A). Thành phần chỉ TRÌNH BÀY: `payload` là chuỗi mờ do PMS sinh, `amount` là số
// tiền còn thiếu PMS đã tính và định dạng sẵn. Website không dựng lại VietQR (TLV, BIN, CRC, nội dung), không tính
// số tiền, không gọi mạng, không ghi payload ra log, không lưu vào bộ nhớ trình duyệt. Mã bổ sung cho hướng dẫn
// chuyển khoản bằng chữ (tài khoản, nội dung, nút sao chép), không thay chúng: thiếu hoặc sai đầu vào thì không vẽ gì.
//
// Độ mới: thành phần không giữ trạng thái giữa các payload. Bên dùng chỉ truyền `payload` khi dữ liệu PMS vừa lấy
// được; không làm mới được thì bỏ `payload` để mã biến mất (`key` theo payload khiến mã mới thay hẳn mã cũ).

import { Download, QrCode } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { useEffect, useId, useRef, useState } from 'react'
import { buttonClass } from '@/components/ui/Button'
import { renderableQr } from '@/features/payment/qr-input'
import {
  browserSaveEnvironment,
  canvasToPng,
  savePng,
  type SaveEnvironment,
} from '@/features/payment/qr-image'
import { ColumnHeading } from './DepositColumns'

/** Cạnh ảnh lưu (px CSS). Đủ lớn để quét lại từ thư viện ảnh; nhân thêm tỉ lệ điểm ảnh của màn hình. */
const SAVED_IMAGE_SIZE = 768
/** Cỡ gốc của SVG; hiển thị co theo khung (tối đa 17,5 rem). Ở màn 320 px còn khoảng 218 px, camera vẫn quét được. */
const SHOWN_SIZE = 232
/** Viền yên tĩnh theo chuẩn QR: 4 module. */
const QUIET_ZONE_MODULES = 4

type Phase = 'idle' | 'capturing' | 'saved' | 'failed'

type Props = {
  /** Chuỗi QR do PMS cấp; thiếu hoặc không hợp lệ thì không vẽ gì. */
  payload?: string
  /** Số tiền còn thiếu do PMS tính, đã định dạng. Thiếu thì không vẽ mã (khách phải thấy số tiền). */
  amount?: string
  /**
   * `card` (mặc định): khối có viền, kèm hai lưu ý ngay trong khối. `column`: cột của thẻ cọc ba cột (không viền, không
   * lưu ý; lưu ý đứng ở chân thẻ qua `VietQrNotes`).
   */
  variant?: 'card' | 'column'
  /** Chỉ dành cho test: thay môi trường lưu ảnh. */
  saveEnvironment?: SaveEnvironment
}

/** Hai lưu ý của mã (kiểm tên chủ tài khoản; mã chỉ đúng với số tiền lúc tải trang). Đặt ở chân thẻ của bố cục cột. */
export function VietQrNotes() {
  const t = useTranslations('payment.vietQr')
  return (
    <>
      <p>{t('verifyHolder')}</p>
      <p>{t('manualFallback')}</p>
    </>
  )
}

export function VietQrCode({ payload, amount, variant = 'card', saveEnvironment }: Props) {
  const input = renderableQr({ payload, amount })
  if (!input) return null
  return (
    <QrCard
      key={input.payload}
      payload={input.payload}
      amount={input.amount}
      variant={variant}
      saveEnvironment={saveEnvironment}
    />
  )
}

function QrCard({
  payload,
  amount,
  variant,
  saveEnvironment,
}: {
  payload: string
  amount: string
  variant: 'card' | 'column'
  saveEnvironment?: SaveEnvironment
}) {
  const column = variant === 'column'
  const t = useTranslations('payment.vietQr')
  const heading = useId()
  const [phase, setPhase] = useState<Phase>('idle')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Canvas chỉ dựng khi khách bấm lưu: không tốn gì lúc tải trang. Effect con (vẽ canvas) chạy trước effect này.
  useEffect(() => {
    if (phase !== 'capturing') return
    let active = true
    void (async () => {
      const canvas = canvasRef.current
      const png = canvas ? await canvasToPng(canvas) : undefined
      const outcome = png
        ? await savePng(png, saveEnvironment ?? browserSaveEnvironment())
        : 'failed'
      if (active)
        setPhase(outcome === 'failed' ? 'failed' : outcome === 'cancelled' ? 'idle' : 'saved')
    })()
    return () => {
      active = false
    }
  }, [phase, saveEnvironment])

  return (
    <section
      aria-labelledby={heading}
      className={
        column
          ? 'text-center'
          : 'mt-4 rounded-control border border-border-soft p-3 text-center min-[26rem]:p-4'
      }
    >
      {column ? (
        <div className="text-left">
          <ColumnHeading icon={QrCode} id={heading}>
            {t('title')}
          </ColumnHeading>
        </div>
      ) : (
        <h3
          id={heading}
          className="flex items-center justify-center gap-2 font-body text-base font-semibold"
        >
          <QrCode aria-hidden className="size-5 shrink-0" strokeWidth={1.6} />
          {t('title')}
        </h3>
      )}
      <p className="mt-2 text-[15px] text-muted">
        {t('amountLabel')} <strong className="block text-xl text-primary">{amount}</strong>
      </p>
      {/* Nền trắng, nét đen, bất kể giao diện: ứng dụng ngân hàng cần tương phản tối đa. Dùng tên màu CSS, không phải token
          của theme, vì mã không được đổi màu theo giao diện (và `theme.test` cấm mã màu ngoài theme.css). */}
      <div
        role="img"
        aria-label={t('imageLabel', { amount })}
        className="mx-auto mt-3 w-full max-w-[17.5rem] rounded-control border border-border-soft bg-white p-1"
      >
        <QRCodeSVG
          value={payload}
          size={SHOWN_SIZE}
          level="M"
          marginSize={QUIET_ZONE_MODULES}
          bgColor="white"
          fgColor="black"
          // Khung bao ngoài đã là `role="img"` có nhãn; SVG không tự nhận `role="img"` thêm lần nữa.
          role="presentation"
          aria-hidden
          className="block h-auto w-full"
        />
      </div>
      {column ? null : (
        <>
          <p className="mt-3 text-sm text-muted">{t('verifyHolder')}</p>
          <p className="mt-1 text-sm text-muted">{t('manualFallback')}</p>
        </>
      )}
      <button
        type="button"
        onClick={() => setPhase('capturing')}
        disabled={phase === 'capturing'}
        aria-busy={phase === 'capturing' || undefined}
        className={buttonClass({ variant: 'secondary' }, 'mt-3')}
      >
        <Download aria-hidden className="size-4" />
        {t('save')}
      </button>
      <p role="status" className="mt-2 min-h-5 text-sm text-primary">
        {phase === 'saved' ? t('saved') : phase === 'failed' ? t('saveFailed') : ''}
      </p>
      {phase === 'capturing' ? (
        <QRCodeCanvas
          ref={canvasRef}
          value={payload}
          size={SAVED_IMAGE_SIZE}
          level="M"
          marginSize={QUIET_ZONE_MODULES}
          bgColor="white"
          fgColor="black"
          aria-hidden
          hidden
        />
      ) : null}
    </section>
  )
}
