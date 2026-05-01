# ---- Build stage ----
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# ---- Production stage ----
FROM node:22-alpine AS runner
WORKDIR /app

# Copy node_modules from builder so the prisma CLI (a devDep) is available
# for running `prisma migrate deploy` at startup
COPY --from=builder /app/node_modules ./node_modules

# Compiled app
COPY --from=builder /app/dist ./dist

# Prisma schema + migrations + config needed by the CLI at runtime
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
COPY package.json ./package.json
COPY tsconfig.json ./tsconfig.json

# Persistent uploads volume mount point
RUN mkdir -p uploads

EXPOSE 8000

# Wait for DB, run migrations, then start the server
CMD ["sh", "-c", "until npx prisma migrate deploy; do echo 'DB not ready, retrying in 3s...'; sleep 3; done && node dist/src/main"]
