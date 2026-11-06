import {
  connectConsumer,
  subscribeToTopic,
  startConsumer,
  disconnectConsumer,
} from "../kafka/consumer.js";

import connectDB from "../config/database.js";

import processedEventModel from "../models/processedEventModel.js";

const startExpenseWorker = async () => {
  try {
    await connectDB(); // Connect worker to MongoDB

    await connectConsumer();

    await subscribeToTopic("expense-events");

    // Although it starts after startConsumer() but code afterwards can only log if an event happens.
    // Thus stated here to let people know consumer is ready although it is about to be ready.
    console.log("Expense Worker started. Waiting for events...");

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
    console.error("Expense Worker failed:", error);
    process.exitCode = 1;
  }
};

const shutdown = async () => {
  console.log("Shutting down Expense Worker...");

  try {
    await disconnectConsumer();
  } finally {
    process.exit(0);
  }
};

// SIGINT is typically sent when you press Ctrl+C in a terminal,
// while SIGTERM is commonly sent by a process manager or container runtime to request a graceful stop.
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startExpenseWorker();
