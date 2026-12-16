# Multi-stage Dockerfile for Bodiala Travel (Astro SSR + node:sqlite)
FROM node:24-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Keep the costly photo encoding layer when only application code changes.
COPY scripts/optimize-images.mjs ./scripts/
COPY public/images ./public/images
RUN npm run images
COPY . .
RUN npm run build

FROM node:24-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
RUN mkdir -p /app/data/uploads

EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
