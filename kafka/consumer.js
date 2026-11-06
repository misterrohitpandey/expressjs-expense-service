import kafkaClient from "../config/kafka.js";

const consumer = kafkaClient.consumer({ groupId: "expense-workers" });

export const connectConsumer = async () => {
  await consumer.connect();
  console.log("Kafka consumer connected successfully");
};

export const subscribeToTopic = async (topic, fromBeginning = true) => {
  await consumer.subscribe({
    topic,
    fromBeginning,
  });
};

export const startConsumer = async (messageHandler) => {
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const event = JSON.parse(message.value.toString());

      await messageHandler({ topic, partition, offset: message.offset, event });
    },
  });
};

export const disconnectConsumer = async () => {
  await consumer.disconnect();
};

export default consumer;
