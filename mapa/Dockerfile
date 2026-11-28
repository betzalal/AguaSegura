FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000

# Copiar manifiestos e instalar solo dependencias de producción
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar el código fuente
COPY . .

EXPOSE 3000

CMD ["node", "src/server.js"]
