FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --build-from-source=sqlite3

COPY src ./src

RUN mkdir -p /app/data /app/uploads

ENV PORT=3001
EXPOSE 3001

CMD ["sh", "-c", "npx knex --knexfile src/db/knexfile.js migrate:latest && node src/server.js"]
