// Đổi chuỗi `YYYY-MM-DD` ↔ `Date` của thư viện lịch. Giữa trưa theo giờ máy để đổi giờ mùa không nhảy ngày.

export const toDate = (iso: string): Date =>
  new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 12)

const pad = (value: number) => String(value).padStart(2, '0')

export const toIsoDay = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
