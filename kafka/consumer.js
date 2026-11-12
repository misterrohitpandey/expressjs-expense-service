import kafkaClient from "../config/kafka.js";
import { publishToDLQ } from "./producer.js";

const consumer = kafkaClient.consumer({ groupId: "expense-workers" });

consumer.on(consumer.events.CONNECT, () => {
  console.log("Kafka consumer connected successfully");
});

consumer.on(consumer.events.DISCONNECT, () => {
  console.log("Kafka consumer disconnected");
});

consumer.on(consumer.events.CRASH, (event) => {
  console.error("Kafka consumer crashed:", event.payload.error);
});

export const connectConsumer = async () => {
  await consumer.connect();
};

export const subscribeToTopic = async (topic, fromBeginning = true) => {
  await consumer.subscribe({
    topic,
    fromBeginning,
  });
};

const retryMessageHandler = async (messageHandler, payload) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await messageHandler(payload);
      return;
    } catch (error) {
      console.log(
        `Event processing failed. Attempt ${attempt}/${maxAttempts}:`,
        error.message,
      );

      if (attempt === maxAttempts) {
        console.log("Maximum retry attempts reached. Publishing event to DLQ.");

        await publishToDLQ(payload.topic, payload.event, error);
        return;
      }

      const delay = 1000 * 2 ** (attempt - 1);

      console.log(`Retrying event in ${delay / 1000} seconds...`);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

export const startConsumer = async (messageHandler) => {
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const rawMessage = message.value.toString();

      let event;

      try {
        event = JSON.parse(rawMessage);
      } catch (error) {
        console.error("Invalid JSON message received:", error.message);

        // Route malformed messages to DLQ.
        await publishToDLQ(
          topic,
          {
            eventId: `malformed-${topic}-${partition}-${message.offset}`,
            eventType: "MalformedMessage",
            data: {
              rawMessage,
              partition,
              offset: message.offset,
            },
          },
          error,
        );

        console.log("Malformed message published to DLQ:", message.offset);
        return;
      }

      // Process valid JSON messages with retries.
      await retryMessageHandler(messageHandler, {
        topic,
        partition,
        offset: message.offset,
        event,
      });
    },
  });
};

export const disconnectConsumer = async () => {
  await consumer.stop();
  await consumer.disconnect();
};

export default consumer;
