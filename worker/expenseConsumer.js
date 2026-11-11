// This worker listens for expense-related Kafka events, guards against reprocessing
// duplicate events, and records processed event IDs to keep the stream idempotent.
import {
  connectConsumer,
  subscribeToTopic,
  startConsumer,
  disconnectConsumer,
} from "../kafka/consumer.js";

import {
  connectProducer,
  disconnectProducer,
  publishToDLQ,
} from "../kafka/producer.js";

import connectDB, { disconnectDB } from "../config/database.js";
import processedEventModel from "../models/processedEventModel.js";
import { createTopic } from "../kafka/topicAdmin.js";

let isShuttingDown = false;

// Start the worker by connecting to MongoDB and Kafka before consuming messages.
const startExpenseWorker = async () => {
  try {
    // Connect the worker to MongoDB so it can read/write processed event records.
    await connectDB();

    // Establish the Kafka consumer connection before subscribing to topics.
    await connectConsumer();

    // Establish the Kafka producer connection so the worker can publish to the dead-letter queue.
    await connectProducer();

    // Make sure the dead-letter queue topic exists so failed events can be routed there.
    await createTopic("expense-events.DLQ");

    // Subscribe to the main expense stream to receive incoming events.
    await subscribeToTopic("expense-events");

    // Although it starts after startConsumer() but code afterwards can only log if an event happens.
    // Thus stated here to let people know consumer is ready although it is about to be ready.
    console.log("Expense Worker started. Waiting for events...");

    // Process each incoming message. The callback receives Kafka metadata and the event payload.
    await startConsumer(async ({ topic, partition, offset, event }) => {
      // Check whether this event has already been processed.
      const alreadyProcessed = await processedEventModel.findOne({
        eventId: event.eventId,
      });

      if (alreadyProcessed) {
        console.log("Duplicate event skipped:", event.eventId);
        return;
      }

      // Process the event.
      console.log("Processing Expense Event:", {
        topic,
        partition,
        offset,
        event,
      });

      // Record the successfully processed event to avoid duplicacy.
      await processedEventModel.create({
        eventId: event.eventId,
        eventType: event.eventType,
      });
    });
  } catch (error) {
    // Log and exit with a non-zero status if startup or consumption fails.
    console.error("Expense Worker failed:", error);
    process.exitCode = 1;
  }
};

// Gracefully close Kafka resources when the process is being terminated.
const shutdown = async () => {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log("Shutting down Expense Worker...");

  try {
    console.log("Stopping Kafka consumer...");
    await disconnectConsumer();
    console.log("Kafka consumer disconnected.");

    console.log("Disconnecting Kafka producer...");
    await disconnectProducer();
    console.log("Kafka producer disconnected.");

    console.log("Disconnecting MongoDB...");
    await disconnectDB();
    console.log("MongoDB disconnected.");
  } catch (error) {
    console.error("Shutdown error:", error);
    process.exitCode = 1;
  }

  console.log("Expense Worker shut down successfully.");
};

// SIGINT is typically sent when you press Ctrl+C in a terminal,
// while SIGTERM is commonly sent by a process manager or container runtime to request a graceful stop.
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Start the worker once the module is loaded.
startExpenseWorker();
