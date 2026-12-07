// Tên `action` của Turnstile (FE-09 M4): widget gắn vào token, server đối chiếu. Mỗi cửa một tên riêng nên token của
// biểu mẫu này không dùng được cho cửa kia. Tệp thuần: trình duyệt và server dùng chung.
export const CHALLENGE_ACTION = {
  bookingSubmit: 'booking_submit',
  contactInquiry: 'contact_inquiry',
} as const

export type ChallengeAction = (typeof CHALLENGE_ACTION)[keyof typeof CHALLENGE_ACTION]

/** `failed`: token thiếu, sai, hết hạn hoặc đã dùng · `unavailable`: không xác minh được. Cả hai đều từ chối. */
export type ChallengeRefusal = 'failed' | 'unavailable'
