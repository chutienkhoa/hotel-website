import { serveGalleryImage } from '@/features/website-config/gallery-image-proxy'

type Context = { params: Promise<{ imageId: string }> }

// `HEAD` được Next.js suy ra từ `GET`.
export async function GET(request: Request, { params }: Context): Promise<Response> {
  return serveGalleryImage(request, (await params).imageId)
}
