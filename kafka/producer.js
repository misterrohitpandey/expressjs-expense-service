import kafka from "../config/kafka.js";

const producer = kafka.producer();

// Connect the producer before publishing messages.
export const connectProducer = async () => {
  await producer.connect();
  console.log("Kafka Producer connected successfully");
};

// Close the producer connection during application shutdown.
export const disconnectProducer = async () => {
  await producer.disconnect();
};

// Publish a message to the given topic as a JSON-encoded payload.
export const publishMessage = async (topic, message) => {
  await producer.send({
    topic,
    messages: [
      {
        value: JSON.stringify(message),
      },
    ],
  });
};

// Publish a failed event to the dead-letter queue (DLQ) topic for later inspection.
export const publishToDLQ = async (topic, event, error) => {
  await publishMessage("expense-events.DLQ", {
    ...event,
    originalTopic: topic,
    failedAt: new Date().toISOString(),
    failureReason: error.message,
  });

  console.log("Event published to DLQ:", event.eventId);
};

export default producer;
