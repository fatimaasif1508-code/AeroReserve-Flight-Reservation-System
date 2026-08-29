# AeroReserve — full-stack build (React frontend + Express/MongoDB backend)
FROM node:20

# libcurl4 is required by the embedded MongoDB binary
RUN apt-get update && apt-get install -y --no-install-recommends libcurl4 ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund

COPY . .

# Build the React frontend (outputs to dist/, served by the Express server)
RUN npm run build

# Pre-download the embedded MongoDB binary so first boot is fast.
# If a real MongoDB is provided via MONGODB_URI, the embedded one is not used.
RUN node server/warmup.js

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server/index.js"]
