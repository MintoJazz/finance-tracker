# Duas imagens saem daqui:
#   docker build --target migrate -t finance-tracker-migrate .   aplica as migrações e termina
#   docker build -t finance-tracker .                            o app
# Nenhum segredo entra no build; as variáveis do .env.example são lidas quando o container sobe.

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# O "hoje" do app (lib/civil-date.ts) e o CURRENT_DATE das views seguem estes fusos;
# em UTC, o dia viraria às 21h de Brasília.
ENV TZ=America/Sao_Paulo
ENV PGOPTIONS="-c timezone=America/Sao_Paulo"

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Só a CLI do Prisma, nas versões do package-lock.json: as dependências inteiras passam de 2 GB.
FROM base AS migrate
COPY package-lock.json /tmp/
RUN npm install --no-audit --no-fund $(node -p "const p = require('/tmp/package-lock.json').packages; ['prisma', 'dotenv'].map((n) => n + '@' + p['node_modules/' + n].version).join(' ')")
COPY prisma7.config.ts ./
COPY prisma/schema prisma/schema
COPY prisma/migrations prisma/migrations
USER node
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

FROM deps AS build
COPY . .
RUN npx prisma generate && npm run build

FROM base AS app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
