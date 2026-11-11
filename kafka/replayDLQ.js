import kafkaClient from "../config/kafka.js";
import {
  connectProducer,
  disconnectProducer,
  publishMessage,
} from "./producer.js";

const replayDLQ = async () => {
  const consumer = kafkaClient.consumer({
    groupId: `expense-dlq-replay-${Date.now()}`,
  });

  let consumerConnected = false;
  let producerConnected = false;

  let resolveReplay;
  let rejectReplay;

  let timeoutId;

  // Create a promise that will be resolved when the target event is found and replayed.
  const replayCompleted = new Promise((resolve, reject) => {
    resolveReplay = resolve;
    rejectReplay = reject;
  });

  try {
    await connectProducer();
    producerConnected = true;

    await consumer.connect();
    consumerConnected = true;

    // Get the target event ID from the environment variable.
    const targetEventId = process.env.REPLAY_EVENT_ID;

    if (!targetEventId) {
      throw new Error("REPLAY_EVENT_ID is required");
    }

    // Set a timeout to reject the replay promise if the target event is not found within 15 seconds.
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Target event not found in DLQ"));
      }, 15000);
    });

    // Read DLQ messages from the beginning.
    await consumer.subscribe({
      topic: "expense-events.DLQ",
      fromBeginning: true,
    });

    console.log("DLQ replay utility started");

    // Run Consumer
    consumer
      .run({
        eachMessage: async ({ message }) => {
          const failedEvent = JSON.parse(message.value.toString());

          // Only replay the event that matches the target event ID.
          if (failedEvent.eventId !== targetEventId) {
            return;
          }

          // Republish the original event to the primary topic
          await publishMessage("expense-events", {
            eventId: failedEvent.eventId,
            eventType: failedEvent.eventType,
            data: failedEvent.data,
          });

          console.log("Replayed event:", failedEvent.eventId);

          // Resolve the replay promise to indicate success.
          resolveReplay(failedEvent.eventId);
        },
      })
      .catch(rejectReplay);

    // Wait for either the replay to complete or a timeout of 15 seconds.
    const replayedEventId = await Promise.race([
      replayCompleted,
      timeoutPromise,
    ]);

    console.log("Replay completed:", replayedEventId);
  } catch (error) {
    console.error("DLQ replay failed:", error);
  } finally {
    try {
      if (consumerConnected) {
        await consumer.stop();
        await consumer.disconnect();
      }
    } finally {
      if (producerConnected) {
        await disconnectProducer();
      }
    }

    clearTimeout(timeoutId);
    console.log("DLQ replay connections closed");
  }
};

replayDLQ();
