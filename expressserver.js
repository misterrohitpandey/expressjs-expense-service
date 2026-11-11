// Node.js built-in module imports

// Third party library imports
import "dotenv/config";
import express from "express";
import connectDB, { disconnectDB } from "./config/database.js"; // Importing the database connection function
import authRoutes from "./routes/authRoutes.js";
import pageRoutes from "./routes/pageRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import { connectProducer, disconnectProducer } from "./kafka/producer.js";

//--------------- Start of Express server setup -----------------//

// Create an instance of the Express application
const app = express();

// Middleware to parse JSON request bodies.
// It reads the request stream, parses the JSON, and puts the result on req.body.
app.use(express.json());

// Mounting the routes
app.use("/auth", authRoutes); // authRoutes at the /auth path
app.use(pageRoutes);
app.use("/expenses", expenseRoutes);

// THE GLOBAL 404 CATCH-ALL
app.use((req, res, next) => {
  res.status(404).json({ message: "Page not found" });
});

const PORT = process.env.PORT || 3000;

let server;
let isShuttingDown = false;
const startServer = async () => {
  try {
    await connectDB(); // Call the database connection function before creating the Express app

    await connectProducer(); // Connect the Kafka producer before starting the server

    server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start the application:", error);
    process.exit(1);
  }
};

// Graceful shutdown producer connection on SIGINT and SIGTERM signals
const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`${signal} received. Shutting down the Express server...`);

  try {
    // Stop accepting new HTTP requests and wait for ongoing requests.
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      console.log("HTTP server closed successfully.");
    }

    await disconnectProducer();
    console.log("Kafka producer disconnected successfully.");

    await disconnectDB();

    console.log("Express server shut down successfully.");
  } catch (error) {
    console.error("Error during graceful shutdown:", error);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer(); // Start the server and connect to the database //

//------------------- End of Express server setup -------------------//
