FROM oven/bun:1.4.5 AS deps

WORKDIR /app

COPY package.json bun.lock .

RUN bun install --frozen-lockfile

FROM oven/bun:1.4.5 AS production-deps

WORKDIR /app

COPY package.json bun.lock .

RUN bun install --frozen-lockfile --production

FROM oven/bun:1.4.5 AS build

WORKDIR /app

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun run build

FROM oven/bun:1.4.5 AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY --from=production-deps /app/node_modules ./node_modules
COPY package.json bun.lock ./
COPY --from=build /app/build ./build
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY src/lib/server ./src/lib/server

EXPOSE 3000

CMD ["bun", "./build"]
