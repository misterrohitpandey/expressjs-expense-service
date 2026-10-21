// Node.js built-in module imports
import http from "node:http";
import fs from "node:fs";
import fsPromises from "node:fs/promises";

// Third party library imports
import express from "express";
import connectDB from "./config/database.js"; // Importing the database connection function
import authRoutes from "./routes/authRoutes.js";
import pageRoutes from "./routes/pageRoutes.js";
import expenseModel from "./models/expensemodel.js";

//--------------- Create an instance of the Express application -----------------//
const app = express();

// Middleware to parse JSON request bodies
app.use(express.json());

// Mounting the authRoutes at the /auth path
app.use("/auth", authRoutes);
app.use(pageRoutes);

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

const server = http.createServer((req, res) => {
  // Setting the response header to indicate HTML content
  res.writeHead(200, { "Content-Type": "text/html" });

  // Handling different routes based on the request URL
  if (req.url === "/" && req.method === "GET") {
    // Sending a simple HTML response for the home page
    res.end("<h1>Welcome to the Home Page!</h1>");
  } else if (req.url === "/about" && req.method === "GET") {
    // Reading the about.html file and sending its content as the response
    fsPromises.readFile("./pages/about.html", "utf-8").then((data) => {
      res.end(data);
    });
  } else if (req.url === "/contact" && req.method === "GET") {
    // Creating a readable stream for the contact.html file
    const contactPageStream = fs.createReadStream(
      "./pages/contact.html",
      "utf-8",
    );

    // Handling the 'data' event to send chunks of data to the response
    contactPageStream.on("data", (chunk) => {
      res.write(chunk);
    });

    // Handling the 'end' event to signal the end of the response
    contactPageStream.on("end", () => {
      res.end();
    });
  } else if (req.url === "/services" && req.method === "GET") {
    // Creating a readable stream for the services.html file
    const servicesPageStream = fs.createReadStream(
      "./pages/services.html",
      "utf-8",
    );

    // Piping the readable stream directly to the response instead of using on()
    /* This sends the streamed data directly to the client as it becomes available, 
       instead of loading the entire file or response into memory first. */
    servicesPageStream.pipe(res);
  } else if (req.url.startsWith("/expenses")) {
    if (req.method === "GET") {
      if (req.url.split("/")[2]) {
        // Fetching a specific expense by ID from the database using the expenseModel
        const expenseId = req.url.split("/")[2];
        expenseModel.findOne({ _id: expenseId }).then((selectedExpense) => {
          res.end(JSON.stringify(selectedExpense));
        });
      } else {
        // Fetching all expenses from the database using the expenseModel
        expenseModel.find().then((expenses) => {
          res.end(JSON.stringify(expenses));
        });
      }
    } else if (req.method === "POST") {
      let body = [];

      req.on("data", (chunk) => {
        body.push(chunk);
      });

      req.on("end", async () => {
        const expenseDataString = Buffer.concat(body).toString();
        const expenseDataJson = JSON.parse(expenseDataString);

        /*  According to mongoose documentation, the create() method is asynchronous and returns a promise. 
            Thus using await here because we want to wait for the expense to be created before sending the response back to the client. 
            If we don't use await, the response will be sent back before the expense is created, which can lead to unexpected behavior. 
        */
        const newExpense = await expenseModel.create(expenseDataJson);
        res.end(JSON.stringify(newExpense));
      });
    } else if (req.method === "PUT") {
      let putBody = [];

      req.on("data", (chunk) => {
        putBody.push(chunk);
      });

      req.on("end", async () => {
        const expenseDataString = Buffer.concat(putBody).toString();
        const expenseDataJson = JSON.parse(expenseDataString);

        const updatedRecord = await expenseModel.findOneAndUpdate(
          { name: expenseDataJson.name },
          { amount: expenseDataJson.amount },
          { returnDocument: "after" },
        );

        res.end(JSON.stringify(updatedRecord));
      });
    } else if (req.method === "DELETE" && req.url.split("/")[2]) {
      let expenseIdToDelete = req.url.split("/")[2];
      expenseModel
        .findOneAndDelete({ _id: expenseIdToDelete })
        .then((deletedExpense) => {
          res.end("Successfully Deleted!");
        });
    }
  } else {
    res.end("<h1>Page not found.</h1>");
  }
});

/* server.listen(3000, () => {
  console.log("Server running at http://localhost:3000/");
}); */
