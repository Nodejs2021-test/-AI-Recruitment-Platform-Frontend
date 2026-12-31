# Stages: base (dependencies) -> dev (updates on change) / builder -> production (the default).
FROM node:22-alpine AS base

WORKDIR /app

# Dependencies come first, so a code change does not reinstall them.
COPY package.json package-lock.json ./
COPY scripts ./scripts
RUN npm ci --no-audit --no-fund


FROM base AS dev

COPY . .

EXPOSE 5174

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --start-interval=2s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:5174/ || exit 1

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]


FROM base AS builder

COPY . .

# Vite writes these into the bundle. Without a backend address the app uses the default in services/endpoints.ts.
ARG VITE_BACKEND_URL=
ARG VITE_PREMIUM_UPGRADE_ENABLED=false
RUN VITE_BACKEND_URL="$VITE_BACKEND_URL" VITE_PREMIUM_UPGRADE_ENABLED="$VITE_PREMIUM_UPGRADE_ENABLED" npm run build


FROM nginx:alpine AS production

# The host may set another port. Nginx fills it into the template when it starts.
ENV PORT=5174

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 5174

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s --retries=3 \
    CMD wget -q --spider "http://127.0.0.1:$PORT/" || exit 1
