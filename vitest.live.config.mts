import { defineConfig, mergeConfig } from 'vitest/config'
import base from './vitest.config.mts'

// Xác minh với PMS THẬT chạy cục bộ (FE-02, TP-F2-90…93). Không thuộc `pnpm test`: chỉ chạy khi người
// vận hành chỉ định môi trường qua biến `PMS_LIVE_*` (xem docs/specs/FE-02/04-test-plan.md).
const merged = mergeConfig(
  base,
  defineConfig({ test: { environment: 'node', testTimeout: 60_000, fileParallelism: false } }),
)

const config = { ...merged, test: { ...merged.test, include: ['e2e/pms-live/**/*.live.test.ts'] } }

export default config
