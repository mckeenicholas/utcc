FROM oven/bun AS build

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile --production

COPY src ./src

RUN bun build src/index.ts --minify --target bun --outdir dist \
    && bun build node_modules/cubing/dist/lib/cubing/chunks/search-worker-entry.js --minify --target bun --outdir dist

FROM oven/bun:alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=build --chown=bun:bun /app/dist ./dist

EXPOSE 8080

USER bun

CMD ["bun", "run", "dist/index.js"]
