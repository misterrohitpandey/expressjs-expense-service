import {
  connectProducer,
  disconnectProducer,
  publishMessage,
} from "./producer.js";

const testProducer = async () => {
  try {
    await connectProducer();

    await publishMessage("expense-events", {
      eventType: "KafkaConnectionTest",
      message: "Hello from node.js expense API",
      timestamp: new Date().toISOString(),
    });

    console.log("Test message published successfully");
  } catch (error) {
    console.error("Kafka producer test failed:", error);
    process.exitCode = 1;
  } finally {
    await disconnectProducer().catch(() => {});
  }
};

await testProducer();
