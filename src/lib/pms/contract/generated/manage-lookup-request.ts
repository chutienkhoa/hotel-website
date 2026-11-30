// TỆP SINH TỰ ĐỘNG. Không sửa tay.
// Nguồn: docs/development/contracts/public-api-v1/schemas/manage-lookup-request.schema.json
// Sinh lại: pnpm contract:types
import 'server-only'

export interface ManageLookupRequest {
  reference: string
  email: string
}
