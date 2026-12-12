# Small official Node image
FROM node:22-alpine

WORKDIR /app

# Copy only the dependency files first so Docker can cache this layer
COPY package*.json ./
RUN npm ci --omit=dev

# Then copy the application code
COPY . .

ENV NODE_ENV=production
EXPOSE 3000

# Do not run as root inside the container
USER node

CMD ["node", "server.js"]