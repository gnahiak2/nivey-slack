# Build stage: compile a standalone binary for the platform being built.
FROM oven/bun:1.5.0-alpine AS build
WORKDIR /app

COPY package.json ./
COPY bun.lock ./
RUN bun install --frozen-lockfile --production

COPY tsconfig.json ./
COPY src/ ./src/
RUN bun run build

# Runtime stage: the compiled binary needs only the musl runtime libraries.
# alpine:3.24 is the Alpine release oven/bun:1.5.0-alpine is based on.
FROM alpine:3.24
USER root
WORKDIR /

RUN apk add --no-cache libgcc libstdc++

COPY --from=build /app/dist/nivey-slack /usr/local/bin/nivey-slack
COPY example.config.json ./

EXPOSE 3000
ENV PORT=3000
LABEL org.opencontainers.image.source="https://github.com/gnahiak2/nivey-slack"
CMD ["nivey-slack"]
