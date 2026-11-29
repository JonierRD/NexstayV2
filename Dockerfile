FROM node:22-bookworm-slim


ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1
WORKDIR /app


RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/desktop/package.json apps/desktop/package.json
COPY packages/database/package.json packages/database/package.json

RUN npm ci

COPY tsconfig.base.json ./
COPY apps/api ./apps/api
COPY packages/database ./packages/database

ENV DATABASE_URL="postgresql://sapay:sapay@postgres:5432/sapay?schema=public"
RUN npm run prisma:generate --workspace @sapay/database \
 && npm run build --workspace @sapay/api

RUN mkdir -p /app/data && chown node:node /app/data
USER node

ENV NODE_ENV=production \
    API_PORT=3333 \
    SAPAY_USER_DATA=/app/data

EXPOSE 3333

CMD ["node", "apps/api/dist/main.js"]
