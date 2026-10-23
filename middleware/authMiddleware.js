import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  // get header from req
  const authHeader = req.headers.authorization;

  // Check whether the Authorization header exists
  if (!authHeader || !authHeader.startsWith("Bearer")) {
    return res
      .status(401)
      .json({ message: "Access denied. Token is required." });
  }

  // Extract the token after "Bearer "
  const authToken = authHeader.split(" ")[1];

  try {
    // Verify signature and expiry
    const requestVerification = jwt.verify(authToken, process.env.JWT_SECRET);

    // Attach authenticated user's information to the request to authorize Expense API requests later
    req.user = requestVerification;

    // Continue to the route handler
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};

export default authMiddleware;
