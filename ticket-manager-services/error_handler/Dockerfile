FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --production

COPY . .

# Create log file
RUN touch error_log.txt && chmod 666 error_log.txt

CMD ["bun", "run", "index.ts"]
