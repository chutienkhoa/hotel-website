'use client'

// Màn đang gửi, đang kiểm tra, chưa rõ và kết quả (S4, S10, S5, S6). Cùng một bộ cho cả ba trang của luồng: khách ở
// trang nào thì thấy tại đó, không phải tải thêm trang trong lúc kết quả chưa rõ.

import type { OutcomeScreen } from '@/features/booking/flow/reducer'
import { RESULT_PATH, useAddress } from './address'
import { Processing } from './Processing'
import { Recovery } from './Recovery'
import { Result } from './Result'
import type { Checkout } from './shared'

export function Outcome({ checkout, screen }: { checkout: Checkout; screen: OutcomeScreen }) {
  // Địa chỉ trang kết quả: tải lại trang lúc này sẽ hỏi lại lượt đặt thay vì mời đặt từ đầu.
  useAddress(RESULT_PATH)
  if (screen === 'sending' || screen === 'checking') {
    return <Processing checkout={checkout} checking={screen === 'checking'} />
  }
  if (screen === 'recovery') return <Recovery checkout={checkout} />
  return <Result checkout={checkout} />
}
