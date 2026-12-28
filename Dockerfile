# Two images are built from this file, see docker-compose.yml

FROM node:24-alpine AS web-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig*.json components.json ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginx:stable-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /app/dist /usr/share/nginx/html

FROM node:24-alpine AS api
ENV NODE_ENV=production HOST=0.0.0.0 PORT=30806 DB_PATH=/data/weight.db
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/src ./src
# A new volume takes over this ownership, so that the unprivileged user can write
RUN mkdir /data && chown node:node /data
USER node
CMD ["node", "src/server.ts"]
