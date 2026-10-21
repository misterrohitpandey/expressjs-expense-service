import express from "express";
import bcrypt from "bcryptjs";
import UserModel from "../models/usermodel.js";

const router = express.Router();

// User registration route /auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate that name, email, and password are provided
    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return res
        .status(400)
        .json({ message: "name, email and password are required" });
    }

    // Normalize the email to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // Check if the email already exists in the database
    UserModel.findOne({ email: normalizedEmail }).then((existingUser) => {
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }
    });

    // Hash the password before saving to the database
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create a new user instance
    const user = UserModel.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    // Send a success response with the created user details (excluding the password)
    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already exists" });
    }

    console.error("Error during user registration:", error);

    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
