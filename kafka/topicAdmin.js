import kafka from "../config/kafka.js";

const admin = kafka.admin();

export const createTopic = async (topic) => {
  await admin.connect();

  try {
    const existingTopics = await admin.listTopics();

    if (existingTopics.includes(topic)) {
      console.log(`Kafka topic already exists: ${topic}`);
      return;
    }

    await admin.createTopics({
      topics: [{ topic, numPartitions: 1, replicationFactor: 1 }],
    });

    console.log(`Kafka topic created successfully: ${topic}`);
  } finally {
    await admin.disconnect();
  }
};
