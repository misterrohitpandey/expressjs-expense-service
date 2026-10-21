import express from "express";

const router = express.Router();

// Route to serve the home page
router.get("/", async (req, res) => {
  try {
    return res
      .status(200)
      .contentType("text/html")
      .send("<h1>Welcome to the Home Page!</h1>");
  } catch (error) {
    console.error("Error fetching expenses:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
