FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma.config.js ./
COPY prisma ./prisma
COPY src ./src

ENV DATABASE_URL="postgresql://test_user:test_password@db-test:5432/test_db?schema=public"
RUN npx prisma generate

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY prisma.config.js ./
COPY prisma ./prisma
COPY --from=builder /app/src ./src

CMD ["node", "src/index.js"]