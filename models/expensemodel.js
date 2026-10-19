import mongoose from "mongoose";

mongoose.connect(
  process.env.MONGODB_URI || "mongodb://localhost:27017/expenseDBExpress",
);

const expenseSchema = mongoose.Schema({
  name: String,
  amount: Number,
});

const Expense = mongoose.model("expense", expenseSchema);
export default Expense;
