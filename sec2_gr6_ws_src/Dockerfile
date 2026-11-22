FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app/sec2_gr6_ws_src

COPY sec2_gr6_ws_src/package*.json ./
RUN npm ci --omit=dev

COPY sec2_gr6_ws_src/ ./
COPY sec2_gr6_fe_src/ /app/sec2_gr6_fe_src/
COPY sec2_gr6_database.sql /app/sec2_gr6_database.sql
RUN mkdir -p /app/sec2_gr6_fe_src/uploads/products \
    && chown -R node:node /app

USER node
EXPOSE 3030

CMD ["sh", "-c", "npm run db:seed-docker-admin && exec npm start"]
