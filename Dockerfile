# Image of the public hotel website (STG-WEB-02): Next.js standalone, non-root, no secret and no configuration inside.
#
# Build for the staging VPS (linux/amd64), also from an Apple Silicon Mac:
#   docker buildx build --platform linux/amd64 --load -t hotel-website:local .
#
# The context must contain the instance images of this deployment (public/instance, not tracked by Git); the build fails
# without them. An instance without banners: --build-arg INSTANCE_ASSETS=none.
# All application configuration is read at run time (docs/development/environment-variables.md).

# Node version of .nvmrc (checked below); the digest pins the multi-platform image index.
ARG NODE_IMAGE=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# --- dependencies (frozen lockfile) -------------------------------------------------------------------------------------
FROM base AS deps
COPY .nvmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN test "$(cat .nvmrc)" = "$(node -p process.versions.node)" \
  || { echo "The Node.js version of NODE_IMAGE differs from .nvmrc" >&2; exit 1; }
# The pnpm version has one source: "packageManager" of package.json.
# Its install script links the native binary, so it is allowed by name.
RUN npm install --global --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"
RUN pnpm install --frozen-lockfile

# --- build --------------------------------------------------------------------------------------------------------------
FROM deps AS build
ARG INSTANCE_ASSETS=required
COPY . .
# The script imports the application's TypeScript manifest schema; the package has no "type" field, which Node.js reports.
RUN node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/prepare-instance-assets.mjs "$INSTANCE_ASSETS"
RUN pnpm build

# --- runtime ------------------------------------------------------------------------------------------------------------
FROM base AS runtime
# HOSTNAME must be set: Docker otherwise sets it to the container id and the server would listen only on that address.
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# Files stay owned by root (read-only for the application); only the image optimizer cache is writable.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
# Asks only this process (no PMS call). Plain bash (the image has no curl): starting a second Node.js process for every
# check took longer than the timeout when the one CPU was busy resizing images.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["bash", "-c", "exec 3<>\"/dev/tcp/127.0.0.1/$PORT\" && printf 'GET /api/health HTTP/1.0\\r\\n\\r\\n' >&3 && head -n 1 <&3 | grep -q ' 200 '"]
CMD ["node", "server.js"]
