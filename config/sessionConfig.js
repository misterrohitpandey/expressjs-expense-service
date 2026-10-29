import session from "express-session";

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is missing");
}

const sessionConfig = session({
  name: "expense.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false, // Local http development only
    sameSite: "lax",
    maxAge: 10 * 60 * 1000, // 10 minutes
  },
});

export default sessionConfig;
