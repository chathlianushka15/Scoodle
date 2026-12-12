FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Folders the app writes to, owned by the non-root user
RUN mkdir -p logs uploads data && chown -R node:node /app

ENV NODE_ENV=production
EXPOSE 3000
USER node

CMD ["node", "server.js"]