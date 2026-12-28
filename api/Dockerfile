# KaamSet API. Built by deploy/docker-compose.yml, or by Railway (railway.json).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# postinstall runs prisma generate; it needs a database address only as text.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
# The full node_modules: prisma (migrations) and tsx (setup-live) are needed on the server.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/generated ./src/generated
COPY package.json prisma.config.ts tsconfig.json ./
COPY prisma ./prisma
USER node
EXPOSE 4000
# Brings the database up to date, then starts the API.
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:prod"]
