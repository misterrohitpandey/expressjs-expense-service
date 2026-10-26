// Node.js built-in module imports

// Third party library imports
import "dotenv/config";
import express from "express";
import connectDB from "./config/database.js"; // Importing the database connection function
import authRoutes from "./routes/authRoutes.js";
import pageRoutes from "./routes/pageRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import session from "express-session";

//--------------- Create an instance of the Express application -----------------//
const app = express();

// Middleware to parse JSON request bodies.
// It reads the request stream, parses the JSON, and puts the result on req.body.
app.use(express.json());

// Configure server-side sessions to securely store temporary OAuth state and PKCE data across Google's redirect.
app.use(
  session({
    name: "expense.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Local http development only
      sameSite: "lax",
      maxAge: 10 * 60 * 1000, // 10 minutes
    },
  }),
);

// Mounting the routes
app.use("/auth", authRoutes); // authRoutes at the /auth path
app.use(pageRoutes);
app.use("/expenses", expenseRoutes);

// THE GLOBAL 404 CATCH-ALL
app.use((req, res, next) => {
  res.status(404).json({ message: "Page not found" });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB(); // Call the database connection function before creating the Express app

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start the application:", error);
    process.exit(1);
  }
};

startServer(); // Start the server and connect to the database //
//------------------- End of Express server setup -------------------//
