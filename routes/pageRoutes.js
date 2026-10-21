import express from "express";
import fs from "node:fs";
import fsPromises from "node:fs/promises";

const router = express.Router();

// Route to serve the home page
router.get("/", async (req, res) => {
  try {
    res
      .status(200)
      .contentType("text/html")
      .send("<h1>Welcome to the Home Page!</h1>");
  } catch (error) {
    console.error("Error fetching home page:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Route to serve the about page
router.get("/about", async (req, res) => {
  try {
    fsPromises.readFile("./pages/about.html", "utf-8").then((data) => {
      res.status(200).contentType("text/html").send(data);
    });
  } catch (error) {
    console.error("Error fetching about page:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Route to serve the contact page
router.get("/contact", async (req, res) => {
  try {
    // Creating a readable stream
    const fileStream = fs.createReadStream("./pages/contact.html", "utf-8");

    // Handling the 'data' event to send chunks of data to the response
    fileStream.on("data", (chunk) => {
      res.write(chunk);
    });

    // Handling the 'end' event to signal the end of the response
    fileStream.on("end", () => {
      res.end();
    });
  } catch (error) {
    console.error("Error fetching contact page:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Route to serve the services page
router.get("/services", async (req, res) => {
  try {
    // Creating a readable stream
    const fileStream = fs.createReadStream("./pages/services.html", "utf-8");

    // If you use .on('data') to read a file and write it to a slow network destination,
    // the data can pile up in RAM because the file is being read faster than the network can send it.
    // .pipe() prevents this by automatically pausing the data flow when necessary.
    fileStream.pipe(res);
  } catch (error) {
    console.error("Error fetching services page:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
