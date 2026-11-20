# ---------- Build ----------
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN node ace build && cd build && npm ci --omit=dev

# ---------- Runtime (API + Worker dùng chung image) ----------
FROM node:24-bookworm-slim
# LibreOffice (Word/PPT -> PDF), Pandoc, FFmpeg (video -> HLS), poppler (trích text PDF)
RUN apt-get update && apt-get install -y --no-install-recommends \
      libreoffice-writer libreoffice-impress libreoffice-calc \
      pandoc ffmpeg poppler-utils fonts-dejavu fonts-liberation ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/build .
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3333
EXPOSE 3333
CMD ["node", "bin/server.js"]
