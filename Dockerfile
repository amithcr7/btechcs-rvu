# BTech Hons RVU — one container: Bun server + static client.
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install
COPY . .
RUN bun run build

FROM oven/bun:1-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json bun.lock* ./
RUN bun install --production --frozen-lockfile || bun install --production
COPY server ./server
COPY client ./client
COPY shared ./shared
COPY content-parts ./content-parts
# Render sets PORT; the server binds 0.0.0.0:$PORT (default 3000).
EXPOSE 3000
CMD ["bun", "server/src/index.ts"]
