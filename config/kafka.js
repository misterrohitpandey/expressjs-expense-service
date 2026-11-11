import { Kafka } from "kafkajs";

// Configure the Kafka client to connect to the broker over Docker's network.
const kafkaClient = new Kafka({
  clientId: "expense-api",
  brokers: [process.env.KAFKA_BROKER || "kafka:9092"],

  retry: {
    initialRetryTime: 300,
    retries: 8,
    maxRetryTime: 30000,
  },
});

export default kafkaClient;
