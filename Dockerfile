# Stage 1: build the React app
FROM node:22-alpine AS client-build
WORKDIR /client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: the API image, which also serves the built React app
FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
COPY --from=client-build /client/dist ./client/dist

RUN mkdir -p logs uploads data && chown -R node:node /app

ENV NODE_ENV=production
EXPOSE 3000
USER node

CMD ["node", "server.js"]