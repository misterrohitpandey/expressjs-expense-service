import { Kafka } from "kafkajs";

const kafkaClient = new Kafka({
  clientId: "expense-api",
  brokers: ["kafka:9092"],
});

export default kafkaClient;
