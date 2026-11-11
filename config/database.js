import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const mongoURI =
      process.env.MONGODB_URI || "mongodb://localhost:27017/expenseDBExpress";
    await mongoose.connect(mongoURI);

    console.log("Connected to MongoDB successfully");
  } catch (error) {
    console.error("Failed to connect to the database:", error);
    process.exit(1); // Exit the process with a failure code
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  console.log("Disconnected from MongoDB successfully");
};

export default connectDB;
