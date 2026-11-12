# Kafka Integration – Expense Management API

An event-driven architecture implementation using **Node.js, Express, MongoDB, Apache Kafka and Docker**.

This project demonstrates asynchronous event communication between an Express REST API and an independent Kafka consumer worker, with a focus on reliability, retry handling, idempotency, Dead Letter Queue (DLQ) and failure recovery.

## Overview

Apache Kafka is integrated into the existing Expense Management API to demonstrate how applications can communicate asynchronously through events.

When an expense is created:

1. Express API saves the expense in MongoDB.
2. Kafka producer publishes an `ExpenseCreated` event.
3. Kafka broker stores the event in the `expense-events` topic.
4. An independent worker consumes the event.
5. The worker checks for duplicate processing and records the processed event ID in MongoDB.

This separates API request handling from downstream event processing.

## Architecture

```mermaid
flowchart TD
    A[Client / Postman] --> B[Express API]
    B --> C[Authentication & Authorization]
    C --> D[Expense Controller]
    D --> E[(MongoDB)]
    D --> F[Kafka Producer]
    F --> G[Kafka Broker]
    G --> H[expense-events Topic]
    H --> I[Independent Consumer Worker]
    I --> J[Idempotency Check]
    J --> K[(ProcessedEvent Collection)]

    I --> L{Processing Failed?}
    L -->|Retry exhausted| M[DLQ Producer]
    M --> N[expense-events.DLQ]
    N --> O[DLQ Replay Utility]
    O --> H
```

## Technology Stack

| Technology         | Purpose                                     |
| ------------------ | ------------------------------------------- |
| Node.js            | Runtime                                     |
| Express.js         | REST API                                    |
| MongoDB            | Database and processed-event tracking       |
| Apache Kafka 4.1.1 | Event streaming                             |
| KafkaJS            | Node.js Kafka client                        |
| Docker             | Containerization                            |
| Docker Compose     | Multi-container orchestration               |
| KRaft              | Kafka metadata management without ZooKeeper |

## Project Structure

```text
expressjs-expense-service/
│
├── config/
│   ├── database.js
│   └── kafka.js
│
├── kafka/
│   ├── producer.js
│   ├── consumer.js
│   ├── topicAdmin.js
│   └── replayDLQ.js
│
├── middleware/
├── models/
│   ├── expenseModel.js
│   ├── processedEventModel.js
│   └── ...
│
├── routes/
├── worker/
│   └── expenseConsumer.js
│
├── docker-compose.yml
├── Dockerfile
├── experssserver.js
└── package.json
```

_The tree highlights Kafka-related files and relevant existing application components._

## Kafka Configuration

Kafka runs in Docker using KRaft mode.

### Broker addresses

| Connection              | Address           |
| ----------------------- | ----------------- |
| Internal Docker network | `kafka:9092`      |
| External host access    | `localhost:29092` |
| Controller              | `kafka:9093`      |

The API and worker use the internal Docker network to communicate with Kafka.

### Kafka client configuration

The KafkaJS client is configured with retry settings:

```js
const kafkaClient = new Kafka({
  clientId: "expense-api",
  brokers: [process.env.KAFKA_BROKER || "kafka:9092"],
  retry: {
    initialRetryTime: 300,
    retries: 8,
    maxRetryTime: 30000,
  },
});
```

## Topics

| Topic                | Purpose                     |
| -------------------- | --------------------------- |
| `expense-events`     | Main expense event stream   |
| `expense-events.DLQ` | Failed and malformed events |

The main topic is configured with one partition and replication factor one for this local learning setup.

The DLQ topic is created programmatically if it does not already exist.

## Producer Implementation

**File:** `kafka/producer.js`

The producer connects to Kafka and publishes JSON-encoded events.

An `ExpenseCreated` event is published after the expense is saved in MongoDB.

Example event:

```json
{
  "eventId": "unique-event-id",
  "eventType": "ExpenseCreated",
  "data": {
    "expenseId": "mongodb-expense-id",
    "name": "Electricity Bill",
    "amount": 1500,
    "userId": "user-id",
    "createdAt": "2026-11-12T10:00:00.000Z"
  }
}
```

The event contains a unique `eventId` to support duplicate detection and event tracking.

## Consumer Implementation

**File:** `kafka/consumer.js`

The consumer runs independently through:

**File:** `worker/expenseConsumer.js`

The worker:

1. Connects to MongoDB.
2. Connects to Kafka.
3. Subscribes to `expense-events`.
4. Consumes incoming events.
5. Checks whether the event has already been processed.
6. Records successfully processed event IDs.

Consumer group: `expense-workers`

This separation allows event processing to happen independently of the API request lifecycle.

## Reliability and Error Handling

### 1. Retry Mechanism

Failed event processing is retried up to three attempts.

Exponential backoff is used:

| Attempt | Retry delay                    |
| ------- | ------------------------------ |
| 1       | 1 second                       |
| 2       | 2 seconds                      |
| 3       | Publish to DLQ if unsuccessful |

### 2. Dead Letter Queue

After the configured processing attempts are exhausted, the event is published to:

`expense-events.DLQ`

The DLQ payload preserves the original event and includes:

- Original topic
- Failure timestamp
- Failure reason

This isolates failed events for inspection and recovery.

### 3. Consumer Idempotency

MongoDB's `ProcessedEvent` collection tracks processed event IDs.

A duplicate event is detected and skipped instead of being processed again.

A unique database index on `eventId` provides an additional safeguard.

### 4. Malformed JSON Handling

Invalid JSON messages are caught during parsing and directly routed to the DLQ.

The original raw message, partition, offset and parsing error are preserved.

### 5. API-Level Idempotency

The expense creation endpoint accepts an `Idempotency-Key` request header.

A compound unique index on `userId` and `idempotencyKey` prevents duplicate expense creation for the same user and request key.

Retrying a request with the same key returns the existing expense.

## DLQ Replay

**File:** `kafka/replayDLQ.js`

A selective replay utility allows a particular failed event to be republished from the DLQ to the original topic.

Features:

- Reads messages from the DLQ.
- Filters by `REPLAY_EVENT_ID`.
- Republishes the selected event.
- Preserves the original event ID, event type and data.
- Uses a timeout when the requested event is not found.
- Closes Kafka connections after execution.

The worker's idempotency check prevents an already-recorded event from being processed again.

## Failure Recovery

Kafka broker failure and recovery were tested locally.

### Consumer recovery

Observed behaviour:

- Connection failures when Kafka was stopped.
- KafkaJS consumer crash events.
- Automatic consumer restart attempts.
- Successful reconnection after Kafka restarted.
- Successful rejoining of the `expense-workers` consumer group.

### Producer failure

Producer publishing was tested while Kafka was unavailable.

Observed behaviour:

- KafkaJS retried the publishing operation.
- The operation eventually failed when retries were exhausted.
- Subsequent expense creation and event publishing worked after Kafka restarted.

### Graceful Shutdown

Both the API and worker implement graceful shutdown using `SIGINT` and `SIGTERM`.

**API shutdown:**

- Close HTTP server.
- Disconnect Kafka producer.
- Disconnect MongoDB.

**Worker shutdown:**

- Stop Kafka consumer.
- Disconnect Kafka consumer.
- Disconnect Kafka producer.
- Disconnect MongoDB.

Both shutdown flows were tested using Docker Compose, with successful process exit code `0`.

## Running the Project

### Prerequisites

- Node.js
- Docker Desktop
- Docker Compose
- Git

### Start containers

```bash
docker compose up -d --build
```

### Check container status

```bash
docker compose ps
```

### View API logs

```bash
docker compose logs -f api
```

### View worker logs

```bash
docker compose logs -f expense-worker
```

### Stop Kafka temporarily

```bash
docker compose stop kafka
```

### Restart Kafka

```bash
docker compose start kafka
```

### Stop all services

```bash
docker compose down
```

For local Kafka console producer and consumer commands, see the project-specific Kafka learning notes.

## Testing Scenarios

The following scenarios were implemented and tested:

- [x] ExpenseCreated event publishing.
- [x] Independent Kafka consumer processing.
- [x] Consumer duplicate-event detection.
- [x] Exponential retry mechanism.
- [x] DLQ topic creation and publishing.
- [x] DLQ publishing failure and recovery.
- [x] Selective DLQ event replay.
- [x] Replay idempotency verification.
- [x] Malformed JSON routing to DLQ.
- [x] API-level idempotency.
- [x] Kafka broker failure and consumer recovery.
- [x] API graceful shutdown.
- [x] Worker graceful shutdown.

## Limitations and Future Improvements

This is a practical learning implementation and is not intended to represent a fully production-hardened distributed system.

Potential improvements include:

- Transactional Outbox Pattern to coordinate MongoDB persistence and Kafka publishing.
- Stronger transactional consumer idempotency.
- Explicit offset management.
- Producer reconnection and failure-management strategy.
- DLQ replay auditing and history.
- Event schema validation and versioning.
- Monitoring, metrics and alerting.
- Multiple partitions and consumer scaling.

**Delivery guarantee:** The implementation does not provide end-to-end exactly-once processing. MongoDB persistence and Kafka publishing are not atomic, and consumer-side idempotency is a basic implementation.

## Learning Outcomes

This project provided hands-on experience with:

- Event-driven architecture.
- Asynchronous communication.
- Kafka producers and consumers.
- Topics, partitions, offsets and consumer groups.
- Retry and exponential backoff.
- Dead Letter Queue and event replay.
- Consumer and API idempotency.
- Broker failure and recovery.
- Graceful shutdown.
- Distributed-system reliability considerations.

---

**Project focus:** Understanding Kafka integration and event-driven communication through a practical Node.js application.
