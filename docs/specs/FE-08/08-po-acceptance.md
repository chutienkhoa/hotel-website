# FE-08 — Hướng dẫn PO nghiệm thu M2 + M3 trên `localhost:3000`

**Ngày:** 2026-12-01 · **Phạm vi:** giao diện và hành vi của M2, M3 với dữ liệu giả lập. **Chưa phải** nghiệm thu với PMS thật (M4).

Bộ tài liệu: [01](01-business-spec.md) · [02](02-technical-design.md) · [03](03-api-integration.md) · [04](04-test-plan.md) · [05](05-tasks-and-readiness.md) · [06](06-reconciliation-and-open-questions.md) · [07](07-design-gate6-requirements.md) · **08**.

## 1. Vì sao cần dữ liệu giả

Màn chi tiết chỉ mở sau khi khách bấm liên kết trong email. Nếu mail hoặc scheduler của PMS Local đang tắt thì không lấy được liên kết thật. Đoạn mã ở mục 3 thay câu trả lời của năm cửa `/api/manage-booking/*` **ngay trong tab trình duyệt của bạn**: không gọi PMS cho quản lý đặt phòng, không gửi email, không tạo hay hủy đặt phòng, không sửa mã hay dữ liệu. Tải lại trang là hết.

## 2. Xem với PMS thật đang chạy (không cần đoạn mã)

| Bước | Mở | Kỳ vọng |
| --- | --- | --- |
| 1 | `/manage-booking`, `/en/manage-booking` | S01: banner, biểu mẫu hai ô, 5 thẻ trạng thái, liên hệ khách sạn |
| 2 | Bấm nút gửi khi ô trống hoặc sai dạng | lỗi trên ô; không có gì được gửi |
| 3 | `/manage-booking/booking`, `/en/manage-booking/booking` | "Chưa xác minh trên trình duyệt này", không dữ liệu đặt phòng |
| 4 | `/manage-booking#token=thu-lien-ket-000000000000000000000` | S03; `#token=…` biến khỏi thanh địa chỉ; **đừng bấm** "Xác nhận truy cập" nếu không muốn gọi PMS (bấm thì PMS trả liên kết không dùng được) |

Gửi biểu mẫu đúng dạng sẽ gọi thao tác tra cứu của PMS thật. Dùng mã và email không có thật nếu muốn xem màn "Kiểm tra email".

### Kiểm lại liên kết trong email

Khi mail PMS đang bật (như lần PO thử ngày 2026-12-01):

1. Xin liên kết mới ở `/manage-booking`. Liên kết sống 15 phút, dùng một lần; mỗi đặt phòng tối đa 5 liên kết mỗi 24 giờ.
2. Bấm nút trong email. Đường dẫn cũ `/manage#token=…` phải tự sang `/manage-booking`, `#token=…` biến khỏi thanh địa chỉ, hiện "Xác minh truy cập".
3. Bấm "Xác nhận truy cập": thấy chi tiết đặt phòng.
4. Mở lại đúng liên kết đó trong email rồi xác nhận: "Liên kết này không dùng được". Liên kết quá 15 phút cho cùng câu này.
5. Bản tiếng Anh: sửa tay `/manage` trong liên kết mới (chưa dùng) thành `/en/manage`; email của PMS hiện chỉ trỏ bản tiếng Việt.

## 3. Xem mọi trạng thái bằng dữ liệu giả

1. Mở `http://localhost:3000/manage-booking` (hoặc `/en/manage-booking`).
2. Mở DevTools → Console, dán toàn bộ đoạn mã dưới, Enter. Chrome có thể đòi gõ `allow pasting` trước.
3. Bấm "Trang chủ" rồi "Đặt phòng của tôi" trên menu, bấm **"Xem đặt phòng đang mở"**.
4. Đổi trạng thái: gõ `xem('...')` trong Console rồi bấm **"Cập nhật"** trên trang.

Không tải lại trang và không gõ địa chỉ mới trong lúc xem: đoạn mã sẽ mất. Dùng menu, liên kết trên trang và nút đổi ngôn ngữ.

```js
;(() => {
  const real = window.fetch
  const base = {
    reference: '7K3M9Q2XDA',
    status: 'CONFIRMED',
    presentation: 'confirmed',
    guestName: 'Khách Thử',
    stay: {
      checkIn: '2027-03-03',
      checkOut: '2027-03-10',
      checkInText: 'Th 4, 03/03/2027',
      checkOutText: 'Th 4, 10/03/2027',
      nights: 7,
      adults: 2,
      children: 0,
    },
    rooms: [{ name: 'Phòng Thử Hướng Biển', quantity: 1 }],
    total: '7.000.000 ₫',
    cancellation: {
      available: true,
      policy: {
        text: 'Hủy miễn phí đến 24 giờ trước giờ nhận phòng tiêu chuẩn. Sau thời điểm đó, vui lòng liên hệ khách sạn.',
        lang: 'vi',
      },
    },
    fromRequest: false,
  }
  const money = { total: base.total, required: '2.100.000 ₫', received: '0 ₫' }
  const when = (text) => ({ text, zone: 'Asia/Ho_Chi_Minh' })
  const open = {
    ...money,
    outstanding: '2.100.000 ₫',
    deadline: when('17:00 Th 2, 01/03/2027'),
    graceEnds: when('17:30 Th 2, 01/03/2027'),
  }
  const transfer = {
    reference: '7K3M9Q2XDA4B',
    bankName: 'Ngân hàng Thử',
    accountNumber: '0000000000',
    accountHolder: 'KHACH SAN THU',
  }
  const closed = { ...base.cancellation, available: false }
  const make = (status, presentation, more = {}) => ({
    ...base,
    status,
    presentation,
    cancellation: closed,
    ...more,
  })
  const bookings = {
    confirmed: base,
    noCancel: make('CONFIRMED', 'confirmed'),
    deposit: make('CONFIRMED', 'deposit-awaiting', {
      cancellation: base.cancellation,
      deposit: { state: 'awaiting', ...open, transfer },
    }),
    grace: make('CONFIRMED', 'deposit-grace', { deposit: { state: 'grace', ...open, transfer } }),
    cancelPending: make('CONFIRMED', 'deposit-cancel-pending', {
      deposit: { state: 'cancel-pending', ...open },
    }),
    paid: make('CONFIRMED', 'deposit-paid', {
      deposit: { state: 'paid', ...money, received: '2.100.000 ₫' },
    }),
    request: make('PENDING_APPROVAL', 'request-waiting', { fromRequest: true }),
    overdue: make('PENDING_APPROVAL', 'request-overdue', { fromRequest: true }),
    rejected: make('REJECTED', 'rejected', { fromRequest: true }),
    expired: make('EXPIRED', 'expired', { fromRequest: true }),
    cancelled: make('CANCELLED', 'cancelled'),
    timeout: make('CANCELLED', 'cancelled-deposit-timeout', {
      deposit: {
        state: 'cancelled-timeout',
        ...money,
        received: '1.000.000 ₫',
        refund: { amount: '1.000.000 ₫', status: 'pending' },
      },
    }),
    checkedIn: make('CHECKED_IN', 'checked-in'),
    checkedOut: make('CHECKED_OUT', 'checked-out'),
    noShow: make('NO_SHOW', 'no-show'),
  }
  let current = 'confirmed'
  let cancelAs = 'cancelled'
  let session = 'ok'
  let unresolved = false
  /** xem('deposit'); xem('confirmed', 'unknown'); xem('confirmed', 'cancelled', 'expired') */
  window.xem = (name = 'confirmed', huy = 'cancelled', phien = 'ok') => {
    if (!bookings[name]) return Object.keys(bookings)
    current = name
    cancelAs = huy
    session = phien
    unresolved = false
    return 'Bấm "Cập nhật" trên trang.'
  }
  window.fetch = (input, init) => {
    const url = String(input)
    if (!url.startsWith('/api/manage-booking/')) return real(input, init)
    const action = url.split('/').pop()
    let body = { status: 'sent' }
    if (action === 'exchange') {
      session = 'ok'
      body = { status: 'ok' }
    } else if (action === 'close') {
      session = 'none'
      body = { status: 'closed' }
    } else if (action === 'detail') {
      body =
        session === 'ok'
          ? {
              status: 'ok',
              viewId: 'x'.repeat(22),
              expiresInSeconds: 1200,
              booking: bookings[current],
              cancelUnresolved: unresolved,
            }
          : { status: session, retryAfterSeconds: 30 }
    } else if (action === 'cancel') {
      body =
        cancelAs === 'refused'
          ? { status: 'refused', reason: 'window-passed' }
          : { status: cancelAs, retryAfterSeconds: 30 }
      if (cancelAs === 'cancelled') current = 'cancelled'
      unresolved = cancelAs === 'unknown' || cancelAs === 'pending'
    }
    return new Promise((done) =>
      setTimeout(
        () =>
          done(
            new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }),
          ),
        800,
      ),
    )
  }
  return 'Đang dùng dữ liệu giả. Gõ xem("?") để thấy danh sách trạng thái.'
})()
```

## 4. Danh sách nghiệm thu

| Màn | Cách mở | Cần thấy |
| --- | --- | --- |
| S02 | biểu mẫu: `7K3M9Q2XDA`, `khach@example.com`, gửi | màn trung tính, không nhắc lại mã hay email; bản EN nói email tiếng Việt |
| S03 | ở `/manage-booking`, Console: `location.hash = 'token=thu-lien-ket-000000000000000000000'` | nút "Xác nhận truy cập"; chỉ bấm mới đi tiếp |
| S04 | `xem('confirmed')`, `xem('noCancel')` | hai cột từ 1280; sao chép mã; nút hủy chỉ ở `confirmed` |
| S05 | `xem('deposit')`, `grace`, `cancelPending`, `paid` | `cancelPending` và `paid` không có tài khoản; không có "số tiền còn lại" |
| S06 | `xem('request')`, `overdue` | chưa xác nhận, chưa giữ phòng; không nút hủy; nhãn vẫn "Chờ xác nhận" |
| S07 | `rejected`, `expired`, `cancelled`, `timeout`, `checkedIn`, `checkedOut`, `noShow` | không nút hủy, không tài khoản |
| S08, S09 | `xem('confirmed')`, bấm "Hủy đặt phòng" | cảnh báo chuyển khoản, chính sách; focus ở "Quay lại"; đang gửi không đóng được; thành công |
| S10 bị từ chối | `xem('confirmed', 'refused')` rồi hủy | không báo thành công |
| S10 chưa rõ, đang xử lý | `xem('confirmed', 'unknown')` hoặc `'pending'` rồi hủy | "Kiểm tra lại"; `unknown` thêm "Gửi lại yêu cầu hủy". Trang giữ trạng thái này tới khi có câu trả lời: `xem('confirmed', 'cancelled')`, "Cập nhật", rồi "Gửi lại yêu cầu hủy" (hoặc đóng phiên) |
| S10 phiên | `xem('confirmed', 'cancelled', 'expired')`, `'none'`, `'limited'`, `'unavailable'`, rồi "Cập nhật" | không dữ liệu đặt phòng |
| Đóng phiên | nút "Đóng phiên truy cập" | "Đã đóng phiên", dữ liệu biến mất |
| S11 | DevTools → thiết bị 390, 768; 320 | một cột, không cuộn ngang; ở dưới 768 "Thông tin lưu trú" của đặt phòng có cọc gập được |

Chữ ngày, tiền trong đoạn mã là chuỗi dựng sẵn bằng tiếng Việt; với website thật chúng được định dạng theo ngôn ngữ trang.

## 5. Còn lại cho M4 (không nghiệm thu ở bước này)

Liên kết thật qua email, phiên và hủy với PMS thật (R8-01…R8-09), múi giờ khách sạn cho hạn hủy và hạn yêu cầu (P1), liên kết từ trang kết quả đặt phòng.
