# RelayLab

**A visual webhook reliability sandbox.**

RelayLab is a browser-based simulation of an integration flow. It will show events moving through a producer, queue, workers, and receiver, including retries and recovery when the receiver becomes unavailable.

## Status

The project is in early implementation. The MVP runs entirely in the browser with synthetic events. It does not send real webhook requests and does not require a backend or database.

## Stack

- React 19 and TypeScript
- Vite
- pnpm, pinned in `package.json` with a committed lockfile
- Vitest for simulation logic and Playwright for browser flows
- Docker multi-stage build with Nginx serving the static app

## Local development

Requirements: Node.js 22.12 or newer and pnpm 12.16.1.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Checks

```sh
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Docker

```sh
docker build -t relaylab .
docker run --rm -p 8080:80 relaylab
```

Then open `http://localhost:8080`.

## Documentation

- [Functional specification](docs/SPECS.md)
