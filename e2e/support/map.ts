import type { BrowserContext } from '@playwright/test'

const MAP_PAGE = '<!doctype html><title>map</title><body style="margin:0;background:#a9dcf0">map'

/** Test không gọi ra ngoài: bản đồ nhúng Google của trang Vị trí được trả bằng một trang giả. */
export async function stubMap(context: BrowserContext): Promise<void> {
  await context.route('https://www.google.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: MAP_PAGE }),
  )
}
