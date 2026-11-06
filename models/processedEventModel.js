import mongoose from "mongoose";

const processedEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
  },
  eventType: {
    type: String,
    required: true,
  },
  processedAt: {
    type: Date,
    default: Date.now,
  },
});

const processedEventModel = mongoose.model(
  "processedEvent",
  processedEventSchema,
);

export default processedEventModel;
