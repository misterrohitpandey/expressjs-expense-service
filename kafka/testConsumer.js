import {
  connectConsumer,
  subscribeToTopic,
  startConsumer,
} from "./consumer.js";

const testConsumer = async () => {
  // Connect to Kafka before setting up the subscription.
  await connectConsumer();

  // Listen for messages published to the expense events topic.
  await subscribeToTopic("expense-events");

  console.log("Listening for expense events...");

  // Start consuming and log each event's Kafka metadata and payload.
  await startConsumer(({ topic, partition, offset, event }) => {
    console.log("Received Kafka Event:", { topic, partition, offset, event });
  });
};

testConsumer();
