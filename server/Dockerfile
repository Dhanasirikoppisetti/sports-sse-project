FROM node:18-slim

WORKDIR /app

RUN apt-get update \
	&& apt-get install -y --no-install-recommends curl \
	&& rm -rf /var/lib/apt/lists/*

COPY server/package*.json ./server/

WORKDIR /app/server

RUN npm install

WORKDIR /app

COPY server ./server
COPY frontend ./frontend

EXPOSE 8080

CMD ["node", "server/index.js"]