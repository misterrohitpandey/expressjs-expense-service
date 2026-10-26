import mongoose from "mongoose";

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    googleId: {
      type: String,
      // If two documents are missing value in this field, MongoDB sees two null values and throws a Duplicate Key Error (E11000) due to 'unique:true'.
      // Combining 'sparse: true' with 'unique: true' excludes the field from index entirely allowing more than 1 field without value to exist without error
      // but the documents that have value for them should have unique string value.
      sparse: true,
      unique: true,
    },
    password: {
      type: String,
      required: false,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);

export default User;
