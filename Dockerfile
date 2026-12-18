FROM node:22-alpine AS builder
# openssl потрібен рушію Prisma на alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma.config.js ./
COPY prisma ./prisma
COPY src ./src

ENV DATABASE_URL="postgresql://test_user:test_password@db:5432/test_db?schema=public"
RUN npx prisma generate

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY prisma.config.js ./
COPY prisma ./prisma
COPY --from=builder /app/src ./src
# згенерований Prisma Client (src/db/prisma.js імпортує його з generated/)
COPY --from=builder /app/generated ./generated

EXPOSE 3000
CMD ["node", "src/index.js"]