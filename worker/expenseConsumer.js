import {
  connectConsumer,
  subscribeToTopic,
  startConsumer,
  disconnectConsumer,
} from "../kafka/consumer.js";

const startExpenseWorker = async () => {
  try {
    await connectConsumer();

    await subscribeToTopic("expense-events");

    // Although it starts after startConsumer() but code afterwards can only log if an event happens.
    // Thus stated here to let people know consumer is ready although it is about to be ready.
    console.log("Expense Worker started. Waiting for events...");

    await startConsumer(({ topic, partitions, offset, event }) => {
      console.log("Processing Expense Event:", {
        topic,
        partitions,
        offset,
        event,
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

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startExpenseWorker();
