FROM oven/bun:1.4.5 AS deps

WORKDIR /app

COPY package.json bun.lock .

RUN bun install --frozen-lockfile

FROM oven/bun:1.4.5 AS build

WORKDIR /app

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun run build

FROM nginx:1.31.10-alpine AS runner

COPY --from=build /app/build /etc/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
