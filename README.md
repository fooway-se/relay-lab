# RelayLab

**A visual webhook reliability sandbox.**

RelayLab is a browser-based demo for exploring how an integration flow behaves when a receiving service becomes slow or unavailable. Visitors can watch events move through a producer, queue, workers, and receiver, then observe retries and recovery.

## Project status

RelayLab is currently in the specification phase. The first release is planned as a client-side simulation with synthetic events; it will not send real webhook requests or require a backend.

## Planned features

- Visual event flow: producer → queue → workers → receiver
- Controls for incoming traffic and worker capacity
- Receiver outage and recovery scenarios
- Retry timing and a dead-letter queue (DLQ)
- Event inspection with delivery history
- Local run support through Docker

## Planned stack

- TypeScript
- React
- Docker for local packaging and running

## Documentation

- [Functional specification](docs/SPECS.md)

## Development

The application implementation and its setup instructions have not been added yet. Run and build commands will be documented here when the initial app is in place.

## Scope

The first release is a self-contained simulation. It will not connect to external webhook providers, store user data, or require accounts, API keys, or secrets.
