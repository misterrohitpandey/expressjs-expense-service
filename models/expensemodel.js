import mongoose from "mongoose";

const expenseSchema = mongoose.Schema({
  name: String,
  amount: Number,
});

const Expense = mongoose.model("expense", expenseSchema);
export default Expense;
