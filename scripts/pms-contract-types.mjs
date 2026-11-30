// Sinh kiểu TypeScript từ JSON Schema canonical của Public API v1 (FE-02, T3b).
//
//   pnpm contract:types                    sinh lại src/lib/pms/contract/generated/
//   node scripts/pms-contract-types.mjs --check [--schemas <dir>] [--out <dir>]
//                                          chỉ so sánh; thoát mã 1 nếu tệp đã commit lệch schema
//
// `$ref` được giải CHỈ từ tệp cục bộ (không tải mạng). Schema là phán quyết runtime; kiểu sinh ra chỉ hỗ
// trợ viết mã (không diễn đạt được `if/then`).
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { compile } from 'json-schema-to-typescript'
import * as prettier from 'prettier'

const root = resolve(import.meta.dirname, '..')
const SCHEMA_BASE = 'https://schemas.hotel.invalid/pms/public/v1/'
const SCHEMA_FILE = /^[a-z0-9-]+\.schema\.json$/

const { values } = parseArgs({
  options: {
    check: { type: 'boolean', default: false },
    schemas: { type: 'string' },
    out: { type: 'string' },
  },
})
const schemaDir = resolve(
  root,
  values.schemas ?? 'docs/development/contracts/public-api-v1/schemas',
)
const outDir = resolve(root, values.out ?? 'src/lib/pms/contract/generated')

function readSchema(fileName) {
  if (!SCHEMA_FILE.test(fileName)) throw new Error(`$ref ngoài bộ hợp đồng: ${fileName}`)
  return readFileSync(join(schemaDir, fileName), 'utf8')
}

const localContract = {
  order: 1,
  canRead: (file) => file.url.startsWith(SCHEMA_BASE),
  read: (file) => readSchema(file.url.slice(SCHEMA_BASE.length)),
}

async function generate() {
  const prettierConfig = await prettier.resolveConfig(join(root, 'src', 'index.ts'))
  const files = readdirSync(schemaDir)
    .filter((name) => name.endsWith('.schema.json'))
    .sort()
  const outputs = new Map()
  for (const fileName of files) {
    const name = fileName.replace(/\.schema\.json$/, '')
    const types = await compile(JSON.parse(readSchema(fileName)), name, {
      bannerComment: [
        '// TỆP SINH TỰ ĐỘNG. Không sửa tay.',
        `// Nguồn: docs/development/contracts/public-api-v1/schemas/${fileName}`,
        '// Sinh lại: pnpm contract:types',
        "import 'server-only'",
      ].join('\n'),
      additionalProperties: false,
      declareExternallyReferenced: true,
      // `common` chỉ có `$defs`, không có kiểu gốc.
      unreachableDefinitions: name === 'common',
      format: false,
      $refOptions: { resolve: { http: false, file: false, contract: localContract } },
    })
    const formatted = await prettier.format(types, { ...prettierConfig, parser: 'typescript' })
    outputs.set(`${name}.ts`, formatted)
  }
  return outputs
}

function existingFiles() {
  try {
    return readdirSync(outDir).filter((name) => name.endsWith('.ts'))
  } catch {
    return []
  }
}

const outputs = await generate()

if (values.check) {
  const problems = []
  for (const [name, content] of outputs) {
    let committed
    try {
      committed = readFileSync(join(outDir, name), 'utf8')
    } catch {
      problems.push(`thiếu ${name}`)
      continue
    }
    if (committed !== content) problems.push(`lệch ${name}`)
  }
  for (const name of existingFiles()) if (!outputs.has(name)) problems.push(`thừa ${name}`)
  if (problems.length > 0) {
    console.error(
      `Kiểu sinh ra không khớp schema (chạy pnpm contract:types):\n- ${problems.join('\n- ')}`,
    )
    process.exit(1)
  }
  console.log(`Kiểu sinh ra khớp ${outputs.size} schema.`)
} else {
  mkdirSync(outDir, { recursive: true })
  for (const name of existingFiles()) if (!outputs.has(name)) rmSync(join(outDir, name))
  for (const [name, content] of outputs) writeFileSync(join(outDir, name), content)
  console.log(`Đã sinh ${outputs.size} tệp vào ${relative(root, outDir)}`)
}
