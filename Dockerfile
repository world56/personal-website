FROM node:24.14.0-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
COPY language ./language
COPY public ./public
COPY src ./src
COPY next.config.ts tsconfig.json ./
COPY scripts/prisma.mjs scripts/build.sh ./scripts/

RUN npm i
RUN npx next telemetry disable
RUN npm run build && sh ./scripts/build.sh

FROM node:24.14.0-alpine

WORKDIR /app

RUN apk add --no-cache openssl \
  && npm i --prefix /opt/prisma prisma@7.10.1 dotenv@17.2.3

COPY --from=build /app/build ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY scripts/prisma.mjs ./scripts/prisma.mjs
COPY scripts/refresh.mjs ./scripts/refresh.mjs
COPY scripts/docker.sh ./docker.sh

RUN chmod +x ./docker.sh

ENV PORT=3000
ENV HOSTNAME=0.0.0.0

EXPOSE 3000

ENTRYPOINT ["/app/docker.sh"]
CMD ["node", "server.js"]
