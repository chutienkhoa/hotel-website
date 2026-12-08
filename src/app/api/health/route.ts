// Kiểm tra sống của container (STG-WEB-02): tiến trình nhận và trả lời HTTP. Cố ý không gọi PMS: PMS gián đoạn hay
// đang triển khai không được làm website bị coi là hỏng, và lần kiểm không được tốn hạn mức lời gọi của PMS.
// Cấu hình sai đã làm tiến trình thoát lúc khởi động (instrumentation), nên ở đây không đọc lại cấu hình.
export const dynamic = 'force-dynamic'

export function GET(): Response {
  return Response.json(
    { status: 'ok' },
    {
      headers: {
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    },
  )
}
