export const SITEVERIFY_URL: string
export function fakeToken(kind?: string, action?: string): string
export function installTurnstileFake(options?: { hostname?: () => string }): {
  calls: Record<string, string>[]
  restore: () => void
}
