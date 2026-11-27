// Next.js gọi `register` một lần khi một instance server khởi tạo và phải hoàn tất trước khi server
// nhận request. Logic cấu hình nằm ở instrumentation-node.ts để không bị biên dịch cho Edge Runtime.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { validateConfigOnStartup } = await import('./instrumentation-node')
    validateConfigOnStartup()
  }
}
