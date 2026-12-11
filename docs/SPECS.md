# RelayLab — Functional Specification

**Version:** 0.1

**Status:** Living specification for the implemented browser MVP

**Last updated:** 2026-12-11

**Product promise:** *A visual webhook reliability sandbox*

## 1. Purpose

RelayLab is a public, interactive web demo that shows how an integration flow handles traffic when a receiving service becomes slow or stops responding. Visitors can watch synthetic events move from a producer through a queue and workers to a receiver, trigger an outage, and follow retries, dead-lettering, recovery, and replay.

The demo makes queueing and delivery reliability understandable without requiring backend expertise. It complements AllMeter by demonstrating general integration and systems design.

## 2. Audience and use cases

The primary audience is product companies, SaaS and e-commerce businesses, and system owners who need reliable integrations.

Visitors can:

1. understand the traffic flow without prior technical knowledge;
2. start, pause, resume, and reset a simulation;
3. see what happens during an outage and when the receiver recovers;
4. inspect the delivery attempts for an individual event;
5. replay a dead-lettered event individually or in a batch.

## 3. Product principles

- No sign-in is required.
- The simulation runs locally in the browser and sends no webhook requests to external systems.
- Flow status and metrics reflect the local simulation state.
- Animations are accompanied by text, counts, and accessible status indicators.
- The UI supports English and Swedish, with English as the default. Changing language does not reset the simulation.

## 4. Main flow

1. The dashboard shows **Producer → Queue → Workers → Receiver**, with numbered nodes and live counts.
2. Starting the simulation creates synthetic events. Packets animate along the delivery path through the queue and workers to the receiver, behind the node circles.
3. Taking the receiver offline causes delivery attempts to fail. When retries remain, the packet returns from the receiver to the workers, waits for its backoff, then travels from the workers to the receiver for another attempt.
4. After the initial attempt and three retries have all failed, the packet travels from the receiver to the DLQ and remains there.
5. Replaying a DLQ event sends its packet from the DLQ back to the queue. The next delivery travels from the queue through workers to the receiver.
6. Restoring the receiver allows pending events to be delivered at the configured worker capacity.
7. Visitors can select events to inspect their payload and delivery history, and can pause, resume, or reset the simulation.

## 5. Implemented features

### 5.1 Simulated flow

- Producer, queue, workers, receiver, retry path, and DLQ are shown as separate parts of the system.
- Packets animate through initial delivery, retry, final failure to the DLQ, and replay back through the queue to the receiver. A route change waits for the current path segment to finish.
- Node counts show received, queued, retrying, and dead-lettered events. Large counts use compact formatting to fit the labels.
- The canvas limits how many event packets are shown at once. Older completed events are summarized so the demo remains responsive.

### 5.2 Controls

- **Start / pause:** start or pause simulation time and packet motion.
- **Receiver on / off:** manually trigger or end an outage.
- **Incoming rate:** adjust how many events the producer creates per second within the supported range.
- **Worker capacity:** adjust how many events workers can process per second.
- **Reset:** clear simulation state and restore the starting values.
- **Prepared outage scenario:** start the simulation, take the receiver offline for five simulated seconds, then restore it automatically. Pausing the simulation also pauses the recovery timer.

Controls show their current values and affect the local simulation state immediately.

### 5.3 Delivery, retries, and DLQ

- Each event has a synthetic ID, type, creation time, and sample payload.
- A delivery attempt to an offline receiver fails. If retries remain, the next attempt is scheduled using exponential backoff: 1, 2, and 4 simulated seconds.
- After three failed retries (four failed delivery attempts total), the event moves to the **dead-letter queue (DLQ)**.
- Delivery to an online receiver is marked as successful.
- Every retained event has an explicit status. Older completed outcomes are summarized in aggregate metrics.

### 5.4 Overview and event inspection

The dashboard shows:

- total events received;
- number waiting in the queue;
- successful deliveries;
- active or scheduled retries;
- number of events in the DLQ;
- estimated delivery delay;
- recent event activity and a delivery history for the selected event.

The estimate uses the current queue size and spare worker capacity (worker capacity minus incoming rate). It shows **Growing** when incoming traffic meets or exceeds capacity, **Receiver offline** during an outage, and **No capacity** when worker capacity is zero.

The simulation retains up to 100 completed event records and the 50 most recent attempts per event. Older completed outcomes remain in aggregate metrics, and the event list indicates how many records were summarized. Active queued, retrying, and in-flight events remain individually modeled.

Selecting an event shows its ID, type, status, payload, and timeline of attempts and status changes. DLQ events can be replayed individually or selected for batch replay. A one-click action also replays the latest DLQ event from the flow overview. Each replay is recorded in the timeline and counts as a new attempt.

## 6. Rules and states

Normal delivery:

`queued → delivering → delivered`

A failed attempt with retries remaining:

`delivering → retry_wait → delivering`

After the final failed attempt (four failures total):

`delivering → dead_letter`

Manual replay:

`dead_letter → queued → delivering`

When paused, simulation time, event transitions, and packet motion are frozen. Reset clears events, counters, and history.

## 7. Copy and explanations

The UI explains queueing, retries, and the DLQ near the flow diagram. It states that after three retries (four failed delivery attempts) an event moves to the DLQ, and that replay returns the event to the queue.

RelayLab is presented as a visual webhook reliability sandbox. The demo must not imply that real services, message queues, or network requests are being used. The README states that events are synthetic and no real webhook requests are sent.

## 8. MVP boundaries

The MVP does not include:

- receiving real webhook requests or connecting to Stripe, Shopify, or other providers;
- user accounts, API keys, secrets, or saved projects;
- a backend server, database, real queue infrastructure, or multi-user mode;
- custom payload transformations;
- exports or long-term event history;
- multiple queues, regions, or distributed workers.

## 9. MVP acceptance criteria

The implemented MVP supports the following:

- visitors can start, pause, resume, and reset the simulation;
- taking the receiver offline produces failed attempts and scheduled retries;
- pending events can be delivered after the receiver comes back online;
- an event that exhausts retries moves to the DLQ and can be replayed;
- packet animation shows the complete delivery, retry, DLQ, and replay paths;
- event inspection shows an understandable delivery history;
- recent DLQ events can be replayed individually or in a batch;
- the prepared outage scenario restores the receiver after five simulated seconds and respects pause;
- visitors can switch between English and Swedish without losing simulation state;
- metrics and visual statuses match the simulation state;
- it is clear that no real webhook requests are being sent.

## 10. Resolved product decisions

- The interface supports both English and Swedish, with English selected by default.
- The prepared outage scenario starts the simulation and restores the receiver after five simulated seconds.
- DLQ events support individual replay, batch replay of selected events, and a one-click replay of the latest DLQ event.
- Replay moves an event back to the queue before it is delivered through the workers again.
