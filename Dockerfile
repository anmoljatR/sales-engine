# Production image for the reel engine: API, render queue, render child processes,
# FFmpeg, Chromium runtime libraries and fonts (including Devanagari for Hindi copy).
#
# Repository-root build entry point for Render default settings.
#   docker run -p 4000:4000 -v $(pwd)/data:/data vyaparify-reel-engine

FROM node:22-bookworm-slim

# Chromium runtime libraries used by Remotion's headless shell, plus FFmpeg and fonts.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg \
      ca-certificates \
      fonts-noto-core \
      fonts-liberation \
      libnss3 \
      libatk1.0-0 \
      libatk-bridge2.0-0 \
      libcups2 \
      libdrm2 \
      libxkbcommon0 \
      libxcomposite1 \
      libxdamage1 \
      libxfixes3 \
      libxrandr2 \
      libgbm1 \
      libasound2 \
      libpango-1.0-0 \
      libcairo2 \
      libxshmfence1 \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    PORT=4000 \
    HOST=0.0.0.0 \
    FFMPEG_PATH=ffmpeg \
    FFPROBE_PATH=ffprobe \
    DATA_DIR=/data \
    DB_FILE=/data/db.json \
    WORK_DIR=/data/work \
    OUTPUT_DIR=/data/output \
    STORAGE_DRIVER=local

WORKDIR /app

COPY vyaparify-reel-engine/package.json vyaparify-reel-engine/package-lock.json ./
RUN npm ci --omit=dev \
 && npm cache clean --force

COPY vyaparify-reel-engine/src ./src
COPY vyaparify-reel-engine/player ./player

RUN mkdir -p /data /data/work /data/output \
 && chown -R node:node /data

USER node

VOLUME ["/data"]
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]
