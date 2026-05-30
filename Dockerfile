FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# NEXT_PUBLIC_CLEANSET_API_URL is inlined into the browser bundle at build time,
# so it MUST be the real backend URL. Set ALLOW_LOCALHOST_API_URL=1 only for
# local Docker testing against a backend on the host.
ARG NEXT_PUBLIC_CLEANSET_API_URL
ARG ALLOW_LOCALHOST_API_URL=0
ENV NEXT_PUBLIC_CLEANSET_API_URL=${NEXT_PUBLIC_CLEANSET_API_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Fail the build loudly instead of silently shipping a frontend that calls the
# wrong API host (a broken bundle is hard to notice until every request fails).
RUN if [ -z "$NEXT_PUBLIC_CLEANSET_API_URL" ]; then \
      echo "ERROR: NEXT_PUBLIC_CLEANSET_API_URL build-arg is required." >&2; \
      echo "       Pass --build-arg NEXT_PUBLIC_CLEANSET_API_URL=https://<backend-url>" >&2; \
      exit 1; \
    elif [ "$ALLOW_LOCALHOST_API_URL" != "1" ] && echo "$NEXT_PUBLIC_CLEANSET_API_URL" | grep -Eq '127\.0\.0\.1|localhost'; then \
      echo "ERROR: NEXT_PUBLIC_CLEANSET_API_URL points to localhost ($NEXT_PUBLIC_CLEANSET_API_URL)." >&2; \
      echo "       The browser bundle would call the user's own machine, not the backend." >&2; \
      echo "       Use the deployed backend URL, or set --build-arg ALLOW_LOCALHOST_API_URL=1 for local testing." >&2; \
      exit 1; \
    fi
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080
CMD ["node", "server.js"]
