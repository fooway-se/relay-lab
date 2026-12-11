# RelayLab — Functional Specification

**Version:** 0.1  
**Status:** Working draft  
**Product promise:** *A visual webhook reliability sandbox*

## 1. Purpose

RelayLab is a public, interactive web demo that shows how an integration flow handles traffic when a receiving service becomes slow or stops responding. Visitors can watch events move from a producer through a queue and workers to a receiver, trigger an outage, and follow the system's recovery.

The demo should make the value of queueing, retries, and controlled recovery understandable to people who do not work with backend systems. It complements AllMeter by demonstrating general integration and systems design.

## 2. Audience and use cases

The primary audience is product companies, SaaS and e-commerce businesses, and system owners who need reliable integrations.

Visitors should be able to:

1. understand the traffic flow without prior technical knowledge;
2. start and control a simulation;
3. see what happens during an outage;
4. see queued events delivered after the receiver recovers;
5. inspect the delivery attempts for an individual event.

## 3. Product principles

- No sign-in is required.
- The simulation runs locally in the browser and sends no webhook requests to external systems.
- The flow, statuses, and metrics update immediately while the simulation runs.
- Visitors can reset the demo to a known starting state.
- Animations are accompanied by text, numbers, and accessible status indicators.

## 4. Main flow

1. The visitor opens RelayLab and sees the flow **Producer → Queue → Workers → Receiver**.
2. The visitor starts the simulation. Events are created continuously and move through the flow.
3. The visitor stops the receiver. New delivery attempts fail, are scheduled for retries, and the queue grows.
4. The visitor starts the receiver again. Workers deliver the events and the queue drains.
5. The visitor selects an event to inspect its payload and delivery history.
6. The visitor can pause, resume, or reset the simulation.

## 5. First-version features

### 5.1 Simulated flow

- Show the producer, queue, workers, and receiver as separate parts of the system.
- Animate events through the flow, with clear visual differences for active delivery, waiting, retrying, successful delivery, and permanent failure.
- Show events waiting when the receiver is offline or when incoming traffic exceeds worker capacity.
- Limit the number of animated objects on screen. Summarize older events in metrics and lists so the demo remains responsive.

### 5.2 Controls

- **Start / pause:** start or pause simulation time.
- **Receiver on / off:** trigger or end an outage.
- **Incoming rate:** adjust how many events the producer creates per second within a safe range.
- **Worker capacity:** adjust how many events the workers can process per second.
- **Reset:** clear the simulation state and restore the starting values.
- **Prepared outage scenario:** start the simulation, take the receiver offline for five simulated seconds, then restore it automatically. Pausing the simulation also pauses the recovery timer.

Controls must always show their current values and affect the simulation immediately.

### 5.3 Delivery and retries

- Each event has a synthetic ID, type, creation time, and small sample payload.
- A delivery attempt to an offline receiver fails and is scheduled for a retry.
- The first version uses exponential backoff: 1, 2, and 4 simulated seconds between attempts.
- After three failed retries, the event moves to the **dead-letter queue (DLQ)**.
- Delivery to an online receiver is marked as successful.
- Events must never be silently dropped: every event always has a visible status.

### 5.4 Overview and event inspection

Show these metrics:

- total events received;
- number waiting in the queue;
- successful deliveries;
- active or scheduled retries;
- number of events in the DLQ;
- estimated delivery delay.

The estimate uses the current queue size divided by spare worker capacity (worker capacity minus incoming rate). It shows **Growing** when incoming traffic meets or exceeds capacity, **Receiver offline** during an outage, and **No capacity** when worker capacity is zero.

The simulation retains up to 100 completed event records and the 50 most recent attempts per event. Older completed outcomes remain in aggregate metrics, and the event list indicates how many records were summarized. Active queued, retrying, and in-flight events remain individually modeled.

When a visitor selects an event, show its ID, type, status, payload, and a timeline of attempts and status changes. An event in the DLQ can be replayed individually or selected with other recent DLQ events for batch replay. Each replay must appear in the timeline and count as a new attempt.

## 6. Rules and states

Events use these states:

`queued → delivering → delivered`

On failure:

`delivering → retry_wait → delivering`

After the retry limit is reached:

`retry_wait → dead_letter`

Manual replay:

`dead_letter → queued`

When the simulation is paused, scheduling, animation progress, and metrics are frozen. Reset clears all events, counters, and history.

## 7. Copy and explanations

The interface should briefly explain terms where they appear. For example: a queue holds events while the receiver is unavailable; retries make new delivery attempts after a delay; a DLQ collects events that need review or manual replay. RelayLab explains these terms near the flow diagram.

The introduction describes RelayLab as a visual webhook reliability sandbox without a separate simulation notice. The README states that the demo runs with synthetic events in the browser and sends no real webhook requests. The demo must not imply that real services, message queues, or network requests are being used.

### Interface language

The UI is available in English and Swedish, with English as the default. Visitors can switch languages without resetting the simulation.

## 8. MVP scope

The first version does not include:

- receiving real webhook requests or connecting to Stripe, Shopify, or other providers;
- user accounts, API keys, secrets, or saved projects;
- a real server, database, queue infrastructure, or multi-user mode;
- custom payload transformations;
- dashboards, exports, or long-term history;
- multiple queues, regions, or distributed workers.

## 9. Acceptance criteria

The first version is ready for a public demo when:

- visitors can start, pause, resume, and reset the simulation;
- taking the receiver offline causes the queue to grow and retries to appear;
- after the receiver comes back online, queued events are delivered at the configured capacity;
- an event that reaches the retry limit moves to the DLQ and can be manually replayed;
- event inspection shows an understandable delivery history;
- selected recent DLQ events can be replayed in one action as well as individually;
- the prepared outage scenario restores the receiver after five simulated seconds and respects pause;
- visitors can switch between English and Swedish without losing simulation state;
- metrics and visual statuses match the simulation state;
- it is clear that no real webhook requests are being sent.

## 10. Resolved product decisions

- The interface supports both English and Swedish, with English selected by default.
- The prepared outage scenario starts the simulation and restores the receiver after five simulated seconds.
- DLQ events support both individual replay and batch replay of selected recent events.
