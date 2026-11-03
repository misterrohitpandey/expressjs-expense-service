import kafka from "../config/kafka.js";

const producer = kafka.producer();

export const connectProducer = async () => {
  await producer.connect();
  console.log("Kafka Producer connected successfully");
};

export const disconnectProducer = async () => {
  await producer.disconnect();
};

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

export default producer;
