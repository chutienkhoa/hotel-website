import { serveRoomImage } from '@/features/rooms/image-proxy'

type Context = { params: Promise<{ slug: string; imageId: string }> }

// `HEAD` được Next.js suy ra từ `GET`.
export async function GET(request: Request, { params }: Context): Promise<Response> {
  return serveRoomImage(request, await params)
}
