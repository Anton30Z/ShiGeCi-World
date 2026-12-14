FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
FROM build AS frontend
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN --mount=type=bind,from=build,source=/root/.npm,target=/root/.npm,rw npm ci --offline --omit=dev --no-audit
COPY --from=frontend /app/dist ./dist
COPY server ./server
EXPOSE 3001
CMD ["node", "server/index.mjs"]
