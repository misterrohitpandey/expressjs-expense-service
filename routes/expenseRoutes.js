import express from "express";
import Expense from "../models/expensemodel.js";

const router = express.Router();

// Route to get all expenses
router.get("/", async (req, res) => {
  try {
    res
      .status(200)
      .contentType("text/html")
      .json({ message: "<h1>Welcome to the Home Page!</h1>" });
  } catch (error) {
    console.error("Error fetching expenses:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});
