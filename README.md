# RelayLab

**A visual webhook reliability sandbox.**

RelayLab is an interactive, browser-only simulation of a webhook delivery system. Synthetic events move through a producer, queue, workers, and receiver. Visitors can trigger an outage, observe retries, follow events into the dead-letter queue (DLQ), and replay them.

## Current implementation

The MVP runs entirely in the browser. It sends no real webhook requests and needs no backend or database. The interface is available in English and Swedish.

The simulation includes:

- adjustable incoming rate and worker capacity;
- manual receiver outages and a prepared five-second outage scenario;
- retry backoff of 1, 2, and 4 simulated seconds, followed by DLQ after four failed delivery attempts;
- animated delivery, retry, DLQ, and replay paths;
- individual and batch replay from event history, plus a one-click action for the latest DLQ event;
- live metrics, event details, delivery history, and reset controls.

See the [functional specification](docs/SPECS.md) for the current behavior and MVP boundaries.

## Stack

- React 19 and TypeScript
- Vite
- pnpm, pinned in `package.json` with a committed lockfile
- Vitest for unit and simulation logic tests
- Playwright for browser tests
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

## License

RelayLab is licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE).
