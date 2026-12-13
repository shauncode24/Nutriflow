# One image: Express serves the built frontend and /api from the same origin.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci
COPY frontend frontend
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci --omit=dev --workspace backend --include-workspace-root && npm cache clean --force
COPY backend/src backend/src
COPY db db
COPY --from=build /app/frontend/dist frontend/dist
USER node
EXPOSE 5000
CMD ["node", "backend/src/server.js"]
