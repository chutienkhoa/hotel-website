'use client'

// Bộ điều khiển đặt phòng của trang: một bản cho cả phiên trong trình duyệt, ghi vào bộ nhớ trang (FE-07/02 mục 9).

import { flowStore } from '../flow/store'
import { createCheckout } from './checkout'

export const bookingCheckout = createCheckout({ store: flowStore })
