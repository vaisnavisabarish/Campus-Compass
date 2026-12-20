# One container: React build served by the Express API. Needs a Postgres DATABASE_URL.
FROM node:22-slim AS web
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server/package*.json server/
RUN npm --prefix server ci --omit=dev
COPY server server
COPY --from=web /app/dist dist
ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["sh", "-c", "node server/scripts/init-db.js --seed && node server/src/index.js"]
