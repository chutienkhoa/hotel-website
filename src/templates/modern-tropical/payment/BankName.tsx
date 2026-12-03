'use client'

// Tên ngân hàng kèm logo trong hướng dẫn chuyển khoản (PMS-WEB-03). Logo đứng trước tên, cùng hàng, căn giữa theo chiều
// dọc, trong ô cố định 56 × 28 px (`object-fit: contain`, giữ tỉ lệ gốc). Logo chỉ để nhận diện: tên do PMS gửi luôn hiện
// nguyên, ảnh có `alt` rỗng để trình đọc màn hình không đọc lặp. Không có mã, mã lạ hoặc ảnh lỗi: biểu tượng ngân hàng
// chung. Logo không ảnh hưởng việc thanh toán hay mã QR.

import Image from 'next/image'
import { useState } from 'react'
import { bankLogo, GENERIC_BANK_ICON } from '@/features/payment/bank-logos'

export function BankName({ name, code }: { name: string; code?: string }) {
  // `key` theo mã: đổi ngân hàng thì thử lại ảnh mới.
  return <Named key={code ?? ''} name={name} code={code} />
}

function Named({ name, code }: { name: string; code?: string }) {
  const logo = bankLogo(code)
  const [failed, setFailed] = useState(false)
  const shown = logo && !failed ? logo : GENERIC_BANK_ICON
  return (
    // Tên tham gia căn theo đường chân chữ để dòng vẫn thẳng hàng với nhãn bên cạnh; logo căn giữa theo chiều dọc.
    <span className="inline-flex max-w-full items-center gap-2 align-middle">
      <span
        data-bank-logo={logo && !failed ? code : 'generic'}
        className="relative h-7 w-14 shrink-0 overflow-hidden rounded-control border border-border-soft bg-white"
      >
        <Image
          src={shown}
          alt=""
          fill
          sizes="56px"
          unoptimized
          className="object-contain p-0.5"
          onError={() => setFailed(true)}
        />
      </span>
      <span className="min-w-0 self-baseline py-0.5 [overflow-wrap:anywhere]">{name}</span>
    </span>
  )
}
