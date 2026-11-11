import express from "express";
import ExpenseModel from "../models/expensemodel.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRole from "../middleware/authorizeRole.js";
import { publishMessage } from "../kafka/producer.js";
import crypto from "node:crypto";

const router = express.Router();

// Route to get all expenses for admin
router.get(
  "/admin/all",
  authMiddleware,
  authorizeRole("admin"),
  async (req, res) => {
    try {
      const allExpenses = await ExpenseModel.find();
      res.status(200).json(allExpenses);
    } catch (error) {
      console.error("Error fetching all expenses:", error);
      res.status(500).json({ message: "Error fetching all expenses" });
    }
  },
);

// Route to get all user specific expenses
router.get("/", authMiddleware, async (req, res) => {
  try {
    const expenses = await ExpenseModel.find({ userId: req.user.userId });
    res.status(200).json(expenses);
  } catch (error) {
    console.error("Error fetching expenses:", error);
    res.status(500).json({ message: "Error fetching expenses" });
  }
});

// Route to get a specific expense by ID
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const expenseId = req.params.id;
    const expense = await ExpenseModel.findOne({
      _id: expenseId,
      userId: req.user.userId,
    });

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    res.status(200).json(expense);
  } catch (error) {
    console.error("Error fetching expense:", error);
    res.status(500).json({ message: "Error fetching expense" });
  }
});

// Route to create a new expense
router.post(
  "/",
  authMiddleware,
  authorizeRole("admin", "manager"),
  async (req, res) => {
    try {
      const { name, amount } = req.body;
      const idempotencyKey = req.headers["idempotency-key"];
      const userId = req.user.userId;

      if (!idempotencyKey) {
        return res.status(400).json({
          message: "Idempotency-Key header is required",
        });
      }

      // Check whether this request was already processed.
      const existingExpense = await ExpenseModel.findOne({
        userId,
        idempotencyKey,
      });

      if (existingExpense) {
        return res.status(200).json({
          message: "Expense already created",
          expense: existingExpense,
        });
      }

      // Create the expense.
      const newExpense = await ExpenseModel.create({
        name,
        amount,
        userId,
        idempotencyKey,
      });

      // Publish ExpenseCreated event to Kafka.
      await publishMessage("expense-events", {
        eventId: crypto.randomUUID(),
        eventType: "ExpenseCreated",
        data: {
          expenseId: newExpense._id,
          name: newExpense.name,
          amount: newExpense.amount,
          userId: newExpense.userId,
          createdAt: newExpense.createdAt,
        },
      });

      return res.status(201).json({
        message: "Expense created successfully",
        expense: newExpense,
      });
    } catch (error) {
      // Handle concurrent requests using the same idempotency key.
      if (error.code === 11000) {
        const existingExpense = await ExpenseModel.findOne({
          userId: req.user.userId,
          idempotencyKey: req.headers["idempotency-key"],
        });

        if (existingExpense) {
          return res.status(200).json({
            message: "Expense already created",
            expense: existingExpense,
          });
        }
      }

      console.error("Error creating expense:", error);

      return res.status(500).json({
        message: "Error creating expense",
      });
    }
  },
);

// Route to update an existing expense
router.put(
  "/:id",
  authMiddleware,
  authorizeRole("admin", "manager"),
  async (req, res) => {
    try {
      const updatedExpense = await ExpenseModel.findOneAndUpdate(
        { _id: req.params.id },
        { name: req.body.name, amount: req.body.amount },
        { returnDocument: "after", runValidators: true },
      );

      if (!updatedExpense) {
        return res.status(404).json({ message: "Expense not found" });
      }

      res.status(200).json({
        message: "Expense updated successfully",
        expense: updatedExpense,
      });
    } catch (error) {
      console.error("Error updating expense:", error);
      res.status(500).json({ message: "Error updating expense" });
    }
  },
);

// Route to delete an expense
router.delete(
  "/:id",
  authMiddleware,
  authorizeRole("admin", "manager"),
  async (req, res) => {
    try {
      const deletedExpense = await ExpenseModel.findOneAndDelete({
        _id: req.params.id,
      });

      if (!deletedExpense) {
        return res.status(404).json({ message: "Expense not found" });
      }

      res.status(200).json({
        message: "Expense deleted successfully",
        expense: deletedExpense,
      });
    } catch (error) {
      console.error("Error deleting expense:", error);
      res.status(500).json({ message: "Error deleting expense" });
    }
  },
);

export default router;
