import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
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

// User login route /auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate that email and password are provided
    if (!email?.trim() || !password?.trim()) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Normalize the email to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // Find the user by email
    const user = await UserModel.findOne({ email: normalizedEmail }).select(
      "+password",
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json("JWT_SECRET environment variable is missing");
    }

    // If login is successful, you can generate a JWT token here. Never put the password in payload.

    /**
     * To load this JWT_SECRET key into process.env, it must be set in .env file on root:
     *
     *  JWT_SECRET=your_generated_secret
     *
     * and configured for two environments:
     *
     * 1. Node.js Local Development:
     *    The `dotenv` package is used to automatically load all variables from the `.env`
     *    file into `process.env`. This removes the need to explicitly pass environment
     *    variables via the terminal command (node --env-file=.env expressserver.js)
     *    when starting the application.
     *
     * 2. Docker Containers:
     *    Variables are injected into `process.env` by Docker Compose.
     *    A placeholder JWT_SECRET: ${JWT_SECRET:?JWT_SECRET must be set} must be defined under environment: in the `docker-compose.yml` file,
     *    which automatically picks up the value from the local environment file and passes it to the container
     *    runtime before the application launches.
     */
    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      tokenType: "Bearer",
      expiresIn: 3600, // Token expiration time in seconds
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error during user login:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
